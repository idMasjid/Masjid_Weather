use serde::{Deserialize, Serialize};
use serde_json::{Value as Json, json};
use std::{
    env, fs, io,
    io::{Read, Write},
    net::{Ipv4Addr, SocketAddrV4, UdpSocket},
    sync::{Arc, Mutex},
    thread,
    time::{SystemTime, UNIX_EPOCH},
};
use tiny_http::{Method, Request, Response, Server};

mod public;
mod media;

const CONFIG: &str = "station.json";
const CACHE: &str = "observations.json";

fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs()
}

fn save(file: &str, data: &impl Serialize) -> io::Result<()> {
    let temp = format!("{file}.tmp");
    fs::write(&temp, serde_json::to_vec(data)?)?;
    fs::rename(temp, file)
}

#[derive(Clone, Copy, Default, Deserialize, Serialize)]
#[serde(rename_all = "lowercase")]
enum Language {
    #[default]
    Fr,
    En,
    Ar,
}

#[derive(Default, Deserialize, Serialize)]
struct Config {
    #[serde(default)]
    screen_language: Language,
    #[serde(skip_serializing_if = "Option::is_none")]
    screen_rotation_seconds: Option<u16>,
    name: String,
    ip: String,
    lat: Option<f64>,
    lon: Option<f64>,
    alt: Option<f64>,
    live_only: bool,
    #[serde(default)]
    logo: Option<String>,
    #[serde(default)]
    scene: Option<String>,
    #[serde(default)]
    media: media::Images,
    #[serde(default,skip_serializing)]
    uploads: media::Changes,
    #[serde(default)]
    hide_friday: bool,
}

impl Config {
    fn valid(&self) -> bool {
        self.media.keys().all(|k|media::valid(k))
            && self.screen_rotation_seconds.is_none_or(|s| (1..=3600).contains(&s))
            && self.name.chars().count() <= 60
            && (self.ip.is_empty() || self.ip.parse::<Ipv4Addr>().is_ok())
            && self.lat.is_some() == self.lon.is_some()
            && self.lat.is_none_or(|v| v.abs() <= 90.)
            && self.lon.is_none_or(|v| v.abs() <= 180.)
            && self.alt.is_none_or(|v| (-500.0..=9000.0).contains(&v))
    }
}

#[derive(Default, Deserialize, Serialize)]
struct History {
    ip: String,
    serial: String,
    hub: String,
    rows: Vec<Json>,
}

#[derive(Default, Serialize)]
struct Station {
    config: Config,
    #[serde(skip)]
    history: History,
    wind: Json,
    strike: Json,
    rain: Json,
    device: Json,
    hub_status: Json,
    last_udp: Json,
    packets: u64,
    filtered: u64,
    observations: u64,
    last_observation: Option<u64>,
    error: Option<String>,
}

fn timestamp(row: &Json) -> u64 {
    row[0].as_u64().unwrap_or_default()
}

impl Station {
    // En mode automatique on suit le numéro de série, même si le bail DHCP change.
    fn receive(&mut self, ip: &str, msg: Json, time: u64) -> bool {
        let h = &mut self.history;
        let kind = msg["type"].as_str().unwrap_or_default();
        let serial = msg["serial_number"].as_str().unwrap_or_default();
        if serial.starts_with("ST-") || serial.starts_with("HB-") {
            self.packets += 1;
            self.last_udp = json!({"ip":ip,"kind":kind,"at":time});
        } else {
            return false;
        }
        if !self.config.ip.is_empty() && self.config.ip != ip {
            self.filtered += 1;
            return false;
        }
        if kind == "hub_status" && serial.starts_with("HB-") {
            if h.hub.is_empty() || h.hub == serial {
                self.hub_status = msg;
            }
            return false;
        }
        if !serial.starts_with("ST-") || (!h.serial.is_empty() && h.serial != serial) {
            return false;
        }
        let field = match kind {
            "obs_st" => "obs",
            "rapid_wind" => "ob",
            "evt_strike" | "evt_precip" => "evt",
            "device_status" => "timestamp",
            _ => return false,
        };
        let valid = |row: &Json, size| {
            row.as_array()
                .is_some_and(|a| a.len() >= size && a.iter().take(size).all(|v| v.is_null() || v.is_number()))
                && (time - 86400..=time + 120).contains(&timestamp(row))
        };
        let data = &msg[field];
        match kind {
            "obs_st" => {
                let before = h.rows.len();
                for row in data.as_array().into_iter().flatten() {
                    if valid(row, 18) && timestamp(row) > h.rows.last().map_or(0, timestamp) {
                        h.rows.push(row.clone());
                    }
                }
                if before == h.rows.len() {
                    return false;
                }
                self.observations += (h.rows.len() - before) as u64;
                self.last_observation = Some(time);
                h.rows.retain(|row| timestamp(row) > time - 86400);
            }
            "rapid_wind" if valid(data, 3) => self.wind = data.clone(),
            "evt_strike" if valid(data, 3) => self.strike = data.clone(),
            "evt_precip" if valid(data, 1) => self.rain = data.clone(),
            "device_status" if data.is_u64() => self.device = msg.clone(),
            _ => return false,
        }
        if h.ip != ip {
            h.ip = ip.to_owned();
            h.serial = serial.to_owned();
            h.hub = msg["hub_sn"].as_str().unwrap_or_default().to_owned();
            if self.hub_status["serial_number"] != h.hub {
                self.hub_status = Json::Null;
            }
        }
        kind == "obs_st"
    }

    fn report(&self) -> String {
        let last = &self.last_udp;
        let hub = if self.config.ip.is_empty() { "auto" } else { &self.config.ip };
        let age = |t: u64| now().saturating_sub(t);
        let packet = match last["at"].as_u64() {
            Some(t) => format!("{} · {} · il y a {} s", last["ip"], last["kind"], age(t)),
            None => "aucun paquet Tempest".to_owned(),
        };
        let observation = self.last_observation.map(|t| format!("il y a {} s", age(t))).unwrap_or_else(|| "aucun".into());
        format!("UDP 50222 · filtre {hub} · {} reçus · {} écartés par IP · dernier paquet {packet} · {} relevés obs_st · dernier relevé reçu {observation} {}\n",
            self.packets, self.filtered, self.observations, self.error.as_deref().unwrap_or(""))
    }

    fn configure(&mut self, mut cfg: Config) -> u16 {
        if !cfg.valid() {return 400}
        if let Err(code)=media::commit(&mut cfg,&self.config.media){return code}
        if cfg.ip != self.config.ip && cfg.ip != self.history.ip {
            *self = Self { error: self.error.take(), ..Self::default() };
            let _ = fs::remove_file(CACHE);
        }
        self.config = cfg;
        200
    }
}

fn listen(station: &Mutex<Station>) -> io::Result<()> {
    let socket = UdpSocket::bind("0.0.0.0:50222")?;
    let mut buffer = [0; 8192];
    loop {
        let (size, sender) = socket.recv_from(&mut buffer)?;
        if let Ok(msg) = serde_json::from_slice(&buffer[..size]) {
            let mut s = station.lock().unwrap();
            if s.receive(&sender.ip().to_string(), msg, now())
                && let Err(e) = save(CACHE, &s.history)
            {
                s.error = Some(format!("Historique non enregistré : {e}"));
            }
        }
    }
}

fn header<'a>(req: &'a Request, name: &'static str) -> &'a str {
    req.headers().iter().find(|h| h.field.equiv(name)).map_or("", |h| h.value.as_str())
}

fn private(ip: Ipv4Addr) -> bool {
    let [a, b, ..] = ip.octets();
    ip.is_private() || ip.is_loopback() || (a == 100 && (64..128).contains(&b))
}

fn allowed_host(host: &str, bind: SocketAddrV4) -> bool {
    if host == format!("localhost:{}", bind.port()) {
        return true;
    }
    host.parse::<SocketAddrV4>().is_ok_and(|addr| {
        addr.port() == bind.port() && private(*addr.ip()) && (bind.ip().is_unspecified() || addr == bind)
    })
}

fn main() -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
    let bind: SocketAddrV4 = env::var("METEO_LISTEN").unwrap_or_else(|_| "127.0.0.1:8787".into()).parse()?;
    let lan = !bind.ip().is_loopback();
    let key = env::var("METEO_ADMIN_KEY").unwrap_or_default();
    let diagnostic = env::args().any(|a| a == "--udp");
    if diagnostic || env::args().any(|a| a == "--healthcheck") {
        let addr =
            if bind.ip().is_unspecified() { SocketAddrV4::new(Ipv4Addr::LOCALHOST, bind.port()) } else { bind };
        // Consulter le récepteur actif sans monopoliser son port UDP.
        let delay = std::time::Duration::from_secs(3);
        for i in 0..=40 {
            if i > 0 { thread::sleep(delay); }
            let mut socket = std::net::TcpStream::connect_timeout(&addr.into(), delay)?;
            if !diagnostic { break; }
            socket.set_read_timeout(Some(delay))?;
            write!(socket, "GET /api/udp HTTP/1.0\r\nHost: {addr}\r\nConnection: close\r\n\r\n")?;
            let mut response = String::new();
            socket.take(4096).read_to_string(&mut response)?;
            print!("{}", response.split_once("\r\n\r\n").ok_or("Réponse locale invalide")?.1);
        }
        return Ok(());
    }
    let public_bind = SocketAddrV4::new(*bind.ip(), env::var("METEO_PUBLIC_PORT").unwrap_or_else(|_| "8788".into()).parse()?);
    let display = Server::http(public_bind)?;
    let server = Server::http(bind);
    #[cfg(all(windows, not(debug_assertions)))]
    if !std::env::args().any(|a| a == "--sans-navigateur") {
        let _ = std::process::Command::new("explorer.exe").arg("http://127.0.0.1:8787").spawn();
    }
    let server = server?;
    let mut s = Station::default();
    match fs::read(CONFIG) {
        Ok(bytes) => s.config = serde_json::from_slice(&bytes)?,
        Err(e) if e.kind() == io::ErrorKind::NotFound => {
            s.config.name = env::var("METEO_NAME").unwrap_or_default();
            s.config.ip = env::var("TEMPEST_HUB_IP").unwrap_or_default();
            s.config.live_only = lan;
        }
        Err(e) => return Err(e.into()),
    }
    if !s.config.valid() {
        return Err("Paramètres de station invalides. Vérifiez le nom, les coordonnées et l’IP du hub.".into());
    }
    if lan && !fs::exists(CONFIG)? {
        save(CONFIG, &s.config)?;
    }
    if let Ok(bytes) = fs::read(CACHE)
        && let Ok(mut h) = serde_json::from_slice::<History>(&bytes)
        && (s.config.ip.is_empty() || h.ip == s.config.ip)
    {
        h.rows.retain(|r| timestamp(r) > now() - 86400);
        if !h.rows.is_empty() {
            s.history = h;
        }
    }
    let station = Arc::new(Mutex::new(s));
    let screen = Arc::clone(&station);
    thread::spawn(move || public::serve(display, screen));
    println!("Affichage public • http://{public_bind}");
    let receiver = Arc::clone(&station);
    thread::spawn(move || {
        if let Err(e) = listen(&receiver) {
            eprintln!("Erreur UDP 50222 : {e}");
            receiver.lock().unwrap().error = Some(format!("Écoute UDP 50222 impossible : {e}"));
        }
    });
    let html = include_str!("../web/index.html").replace(
        "<html lang=\"fr\">",
        if lan { "<html lang=\"fr\" data-service=\"udp\">" } else { "<html lang=\"fr\" data-service=\"pc\">" },
    );
    println!("Tempest  •  http://{bind}  •  UDP 50222");
    if lan && key.is_empty() {
        println!("Configuration en lecture seule. Définissez METEO_ADMIN_KEY pour la modifier.");
    }
    for mut req in server.incoming_requests() {
        let host = header(&req, "Host");
        let client_ok = matches!(req.remote_addr(), Some(std::net::SocketAddr::V4(a)) if private(*a.ip()));
        let (status, mime, body) = if !client_ok || !allowed_host(host, bind) {
            (403, "text/plain", vec![])
        } else {
            match (req.method(), req.url()) {
                (&Method::Post, "/api/config") if header(&req, "Origin") == format!("http://{host}") => {
                    let code = if lan && key.is_empty() {
                        403
                    } else if lan && header(&req, "X-Meteo-Admin") != key {
                        401
                    } else {
                        const LIMIT: usize = 48*1024*1024;
                        if req.body_length().unwrap_or(LIMIT+1) > LIMIT {
                            413
                        } else if header(&req,"Content-Type")!="application/json" {
                            400
                        } else {
                            let mut body=Vec::new();
                            match req.as_reader().read_to_end(&mut body).ok().and_then(|_|serde_json::from_slice(&body).ok()) {
                                Some(cfg) => station.lock().unwrap().configure(cfg),
                                None => 400,
                            }
                        }
                    };
                    (code, "text/plain", vec![])
                }
                (&Method::Post, "/api/config") => (403, "text/plain", vec![]),
                (&Method::Get, "/api/udp") => (200, "text/plain; charset=utf-8", station.lock().unwrap().report().into_bytes()),
                (&Method::Get, "/api/live") => {
                    let s = station.lock().unwrap();
                    let h = &s.history;
                    let time = now();
                    let live = json!({"stats":public::stats(&s,time), "station": *s, "ip": h.ip, "serial": h.serial, "hub": h.hub, "public_port":public_bind.port(),
                        "obs": h.rows.last(), "now": time, "readonly": lan && key.is_empty()});
                    (200, "application/json", live.to_string().into_bytes())
                }
                (&Method::Get, "/api/history") => {
                    (200, "application/json", serde_json::to_vec(&station.lock().unwrap().history.rows)?)
                }
                (&Method::Get, "/" | "/index.html") => (200, "text/html; charset=utf-8", html.as_bytes().to_vec()),
                (&Method::Get, "/app.js") => (200, "text/javascript", include_bytes!("../web/app.js").to_vec()),
                (&Method::Get, path) if path.starts_with("/images/") => media::get(&station,path),
                (&Method::Get, path) => match public::asset(path) {
                    Some((mime, bytes)) => (200, mime, bytes.to_vec()),
                    None => (404, "text/plain", vec![]),
                },
                _ => (404, "text/plain", vec![]),
            }
        };
        let mut res = Response::from_data(body).with_status_code(status);
        if lan {
            res.add_header("Content-Security-Policy: default-src 'self'; connect-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; form-action 'self'".parse::<tiny_http::Header>().unwrap());
        }
        res.add_header("X-Content-Type-Options: nosniff".parse::<tiny_http::Header>().unwrap());
        res.add_header(tiny_http::Header::from_bytes("Content-Type", mime).unwrap());
        res.add_header("Cache-Control: no-store".parse::<tiny_http::Header>().unwrap());
        let _ = req.respond(res);
    }
    Ok(())
}

#[cfg(test)]
mod tests;
