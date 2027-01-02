use super::*;

// Seuls les champs de mesure nécessaires à l'affichage sortent sur le port public.
pub fn stats(s: &Station, time: u64) -> Json {
    let cutoff = time.saturating_sub(86400);
    let rows = s.history.rows.iter().filter(|r| timestamp(r) > cutoff);
    let last = rows.clone().next_back();
    let total = |i: usize| {
        rows.clone()
            .filter_map(|r| r[i].as_f64())
            .reduce(|a, b| a + b)
    };
    let pressure = last.and_then(|r| r[6].as_f64());
    let previous = rows
        .clone()
        .find(|r| time.saturating_sub(timestamp(r)) <= 10800 && r[6].is_number());
    // Deux tracés de 20 points au plus et 48 demi-heures, même pour une journée complète.
    let line = |column: usize| {
        let series: Vec<_> = rows.clone().filter_map(|r| r[column].as_f64()).collect();
        let stride = series.len().div_ceil(20).max(1);
        let mut points: Vec<_> = series.into_iter().rev().step_by(stride).collect();
        points.reverse();
        points
    };
    let mut rain = [0.; 48];
    for row in rows.clone() {
        let half_hour = time.saturating_sub(timestamp(row)) / 1800;
        rain[47 - half_hour as usize] += row[12].as_f64().unwrap_or_default();
    }
    json!({
        "plots":{"6":line(6), "9":line(9), "12":rain.as_slice()},
        "rain24":total(12), "strikes24":total(15),
        "pressure":pressure.map(|p| p/(1.-s.config.alt.unwrap_or_default()/44330.).powf(5.255)),
        "trend":previous.filter(|p| last.is_some_and(|r| timestamp(r) > timestamp(p)))
            .and_then(|p| pressure.map(|n| n-p[6].as_f64().unwrap_or(n)))
    })
}

fn snapshot(s: &Station, time: u64) -> Json {
    let last = s
        .history
        .rows
        .last()
        .filter(|r| timestamp(r) > time.saturating_sub(86400));
    let recent = |evt: &Json, seconds| timestamp(evt) > time.saturating_sub(seconds);
    let place = |v: f64| (v * 10.).round() / 10.;
    let mut result = json!({
        "screen_language": s.config.screen_language,
        "screen_rotation_seconds": s.config.screen_rotation_seconds,
        "now":time, "name":s.config.name, "logo":s.config.logo, "media":s.config.media, "hide_friday":s.config.hide_friday,
        "lat":s.config.lat.map(place), "lon":s.config.lon.map(place),
        "obs":last.map(|row| (0..18).map(|i| if i==16 {Json::Null} else {row[i].clone()}).collect::<Vec<_>>()),
        "wind":recent(&s.wind,15).then(|| json!([s.wind[0],s.wind[1],s.wind[2]])),
        "strike":recent(&s.strike,600), "rain":recent(&s.rain,60),
        "flash":recent(&s.strike,600).then(|| json!([s.strike[0],s.strike[1]])),
        "version":env!("CARGO_PKG_VERSION")
    });
    if let Json::Object(stats) = stats(s, time) {
        result.as_object_mut().unwrap().extend(stats);
    }
    result
}

pub fn asset(path: &str) -> Option<(&'static str, &'static [u8])> {
    Some(match path {
        "/i18n.js" => ("text/javascript", include_bytes!("../web/i18n.js")),
        "/weather.js" => ("text/javascript", include_bytes!("../web/weather.js")),
        "/scenes.js" => ("text/javascript", include_bytes!("../web/scenes.js")),
        "/style.css" => ("text/css", include_bytes!("../web/style.css")),
        "/manrope.woff2" => ("font/woff2", include_bytes!("../web/manrope.woff2")),
        "/cmm.png" => ("image/png", include_bytes!("../web/cmm.png")),
        "/cmm-blanc.png" => ("image/png", include_bytes!("../web/cmm-blanc.png")),
        "/jour.webp" => ("image/webp", include_bytes!("../web/jour.webp")),
        "/soir.webp" => ("image/webp", include_bytes!("../web/soir.webp")),
        "/saisons.webp" => ("image/webp", include_bytes!("../web/saisons.webp")),
        "/hiver.webp" => ("image/webp", include_bytes!("../web/hiver.webp")),
        "/massy.webp" => ("image/webp", include_bytes!("../web/massy.webp")),
        "/couvert.webp" => ("image/webp", include_bytes!("../web/couvert.webp")),
        "/aurores.webp" => ("image/webp", include_bytes!("../web/aurores.webp")),
        _ => return None,
    })
}

pub fn serve(server: Server, station: Arc<Mutex<Station>>) {
    for req in server.incoming_requests() {
        let path = req.url().split('?').next().unwrap_or("/");
        let local =
            matches!(req.remote_addr(), Some(std::net::SocketAddr::V4(a)) if private(*a.ip()));
        let (code, mime, body) = if !local {
            (403, "text/plain", vec![])
        } else if !matches!(req.method(), Method::Get | Method::Head) {
            (405, "text/plain", vec![])
        } else {
            match path {
                "/" | "/index.html" => (
                    200,
                    "text/html; charset=utf-8",
                    include_str!("../web/public.html").replacen(
                        "lang=\"fr\"",
                        match station.lock().unwrap().config.screen_language {
                            Language::Fr => "lang=\"fr\"",
                            Language::En => "lang=\"en\"",
                            Language::Ar => "lang=\"ar\" dir=\"rtl\"",
                        }, 1,
                    ).into_bytes(),
                ),
                "/public.css" => (
                    200,
                    "text/css",
                    include_bytes!("../web/public.css").to_vec(),
                ),
                "/public.js" => (
                    200,
                    "text/javascript",
                    include_bytes!("../web/public.js").to_vec(),
                ),
                "/meteo.json" => (
                    200,
                    "application/json",
                    snapshot(&station.lock().unwrap(), now())
                        .to_string()
                        .into_bytes(),
                ),
                p if p.starts_with("/images/") => media::get(&station, p),
                _ => match asset(path) {
                    Some((mime, bytes)) => (200, mime, bytes.to_vec()),
                    None => (404, "text/plain", vec![]),
                },
            }
        };
        let mut res = Response::from_data(body).with_status_code(code);
        for header in [
            "Cache-Control: no-store",
            "X-Content-Type-Options: nosniff",
            "Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; form-action 'none'; base-uri 'none'",
        ] {
            res.add_header(header.parse::<tiny_http::Header>().unwrap());
        }
        res.add_header(tiny_http::Header::from_bytes("Content-Type", mime).unwrap());
        let _ = req.respond(res);
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn screen_language_defaults_to_french_and_survives_reload() {
        let mut input = json!({"name":"Test","ip":"","live_only":true});
        let legacy: Config = serde_json::from_value(input.clone()).unwrap();
        assert_eq!(serde_json::to_value(legacy).unwrap()["screen_language"], "fr");
        for code in ["fr", "ar", "en"] {
            input["screen_language"] = json!(code);
            let config: Config = serde_json::from_value(input.clone()).unwrap();
            let saved = serde_json::to_vec(&config).unwrap();
            let station = Station {
                config: serde_json::from_slice(&saved).unwrap(),
                ..Station::default()
            };
            assert_eq!(snapshot(&station, 100000)["screen_language"], code);
        }
        input["screen_language"] = json!("unknown");
        assert!(serde_json::from_value::<Config>(input).is_err());
    }

    #[test]
    fn screen_rotation_is_optional_and_bounded() {
        let mut input = json!({"name":"Test","ip":"","live_only":true});
        let config: Config = serde_json::from_value(input.clone()).unwrap();
        assert_eq!(config.screen_rotation_seconds, None);
        for seconds in [0, 1, 5, 30, 3600, 3601] {
            input["screen_rotation_seconds"] = json!(seconds);
            let config: Config = serde_json::from_value(input.clone()).unwrap();
            assert_eq!(config.valid(), (1..=3600).contains(&seconds));
            if config.valid() {
                let station = Station {
                    config: serde_json::from_slice(&serde_json::to_vec(&config).unwrap()).unwrap(),
                    ..Station::default()
                };
                assert_eq!(snapshot(&station, 100000)["screen_rotation_seconds"], seconds);
            }
        }
        input["screen_rotation_seconds"] = json!(2.5);
        assert!(serde_json::from_value::<Config>(input).is_err());
    }

    #[test]
    fn rolling_rain_and_curves_share_the_same_window() {
        let mut s = Station::default();
        let time = 100_000;
        s.history.rows = (0..=1440)
            .rev()
            .map(|minute| {
                let rain = match minute {
                    1440 => 90,
                    1439 => 1,
                    30 => 2,
                    29 | 0 => 3,
                    _ => 0,
                };
                json!([
                    time - minute * 60,
                    0,
                    1,
                    7,
                    90,
                    3,
                    1014,
                    21,
                    65,
                    minute,
                    2,
                    200,
                    rain,
                    0,
                    0,
                    0,
                    2.4,
                    1
                ])
            })
            .collect();
        s.wind = json!([time - 1, 4.7, 242]);
        s.strike = json!([time - 8, 12, 43742]);
        let v = snapshot(&s, time);
        assert_eq!(v["plots"]["12"].as_array().unwrap().len(), 48);
        assert_eq!(v["plots"]["12"][0], 1.0);
        assert_eq!(v["plots"]["12"][46], 2.0);
        assert_eq!(v["plots"]["12"][47], 6.0);
        assert_eq!(v["rain24"], 9.0);
        assert_eq!(v["plots"]["9"].as_array().unwrap().len(), 20);
        assert_eq!(v["plots"]["9"][19], 0.0);
        assert_eq!(v["wind"], s.wind);
        assert_eq!(v["flash"], json!([time - 8, 12]));
        assert_eq!(v["obs"][3], 7);
        assert!(snapshot(&s, time + 15)["wind"].is_null());
        assert!(snapshot(&s, time + 600)["flash"].is_null());
    }

    #[test]
    fn public_data_excludes_private_station_and_expired_rows() {
        let mut s = Station::default();
        s.config.ip = "192.0.2.10".to_owned();
        s.history.serial = "ST-secret".to_owned();
        s.history.rows = vec![
            json!([
                10000, 0, 1, 1, 20, 3, 1020, 10, 40, 0, 0, 0, 6, 1, 4, 9, 2.4, 1
            ]),
            json!([
                99940, 0, 1, 1, 20, 3, 1010, 10, 40, 0, 0, 0, 1, 1, 4, 1, 2.4, 1
            ]),
            json!([
                100000, 0, 1, 1, 20, 3, 1011, 11, 45, 0, 0, 0, 2, 1, 4, 3, 2.4, 1
            ]),
        ];
        let v = snapshot(&s, 100000);
        assert_eq!(v["rain24"], 3.0);
        assert_eq!(v["strikes24"], 4.0);
        assert_eq!(v["trend"], 1.0);
        assert!(v["obs"][16].is_null());
        for hidden in ["config", "serial", "ST-secret", "192.0.2.10"] {
            assert!(!v.to_string().contains(hidden));
        }
        assert!(snapshot(&s, 200000)["obs"].is_null());
    }
}
