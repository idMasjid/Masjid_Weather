use super::*;
use base64::{Engine as _, engine::general_purpose::STANDARD};

pub type Images = std::collections::BTreeMap<String, u64>;
pub type Changes = std::collections::BTreeMap<String, Option<String>>;

pub fn valid(name: &str) -> bool {
    matches!(name, "logo" | "all" | "night")
        || matches!(
            name.strip_suffix("-night").unwrap_or(name),
            "fair" | "cloudy" | "clear" | "rain" | "storm" | "hail" | "breezy" | "snow" | "fog"
        )
}

fn file(name: &str, version: u64) -> String {
    format!("images/{name}-{version}.webp")
}

pub fn get(station: &Mutex<Station>, path: &str) -> (u16, &'static str, Vec<u8>) {
    let path = path.trim_start_matches('/');
    let s = station.lock().unwrap();
    if s.config.media.iter().any(|(k, v)| file(k, *v) == path)
        && let Ok(bytes) = fs::read(path)
    {
        (200, "image/webp", bytes)
    } else {
        (404, "text/plain", vec![])
    }
}

// Le client convertit les images en WebP. Les noms de fichier reçus du navigateur ne sont jamais utilisés.
fn decode(data: &str) -> Result<Vec<u8>, u16> {
    let raw = data.strip_prefix("data:image/webp;base64,").ok_or(400u16)?;
    if raw.len() > 4 * 1024 * 1024 {
        return Err(413);
    }
    let b = STANDARD.decode(raw).map_err(|_| 400u16)?;
    if b.len() < 24
        || &b[..4] != b"RIFF"
        || &b[8..15] != b"WEBPVP8"
        || u32::from_le_bytes(b[4..8].try_into().unwrap()) as usize + 8 != b.len()
    {
        return Err(400);
    }
    Ok(b)
}

pub fn commit(cfg: &mut Config, previous: &Images) -> Result<(), u16> {
    cfg.media = previous.clone();
    let mut writes = Vec::new();
    let stamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64;
    for (name, data) in std::mem::take(&mut cfg.uploads) {
        if !valid(&name) {
            return Err(400);
        }
        if let Some(data) = data {
            let version = stamp.max(previous.get(&name).copied().unwrap_or(0) + 1);
            writes.push((file(&name, version), decode(&data)?));
            cfg.media.insert(name, version);
        } else {
            cfg.media.remove(&name);
        }
    }
    if cfg.logo.as_deref() == Some("custom") && !cfg.media.contains_key("logo") {
        return Err(400);
    }
    if !writes.is_empty() {
        fs::create_dir_all("images").map_err(|_| 500u16)?;
    }
    if writes.iter().any(|(path, b)| fs::write(path, b).is_err()) || save(CONFIG, cfg).is_err() {
        for (path, _) in writes {
            let _ = fs::remove_file(path);
        }
        return Err(500);
    }
    for (name, v) in previous {
        if cfg.media.get(name) != Some(v) {
            let _ = fs::remove_file(file(name, *v));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn upload_slots_are_restricted() {
        assert!(valid("clear-night") && valid("night") && valid("logo"));
        assert!(!valid("../logo") && !valid("logo-night") && !valid("night-night"));
        assert!(decode("data:image/webp;base64,SGVsbG8=").is_err());
    }
}
