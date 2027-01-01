use super::*;

#[test]
fn station_filter_and_duplicates() {
    let mut s = Station::default();
    s.config.ip = "192.168.1.20".into();
    let mut packet = json!({"type":"obs_st","serial_number":"ST-1","hub_sn":"HB-1",
        "obs":[[100000,1,3,7,90,3,1008.16,-2.16,83.5,3400,5.75,442,0.13,1,0,0,2.55,1]]});
    assert!(!s.receive("192.168.1.21", packet.clone(), 100000));
    assert!(s.receive("192.168.1.20", packet.clone(), 100000));
    assert!(!s.receive("192.168.1.20", packet.clone(), 100000));
    packet["serial_number"] = json!("ST-2");
    packet["obs"][0][0] = json!(100060);
    assert!(!s.receive("192.168.1.20", packet, 100060));
    assert_eq!(s.history.rows.len(), 1);
    assert_eq!(s.history.rows[0][7], -2.16);
    assert_eq!((s.packets, s.filtered, s.observations), (4, 1, 1));
    assert_eq!(s.last_observation, Some(100000));
    assert!(s.report().contains("192.168.1.20"));
}

#[test]
fn reject_incomplete_or_expired_observations() {
    let mut s = Station::default();
    let bad = json!({"type":"obs_st","serial_number":"ST-1","obs":[[100000,1,2],null]});
    assert!(!s.receive("127.0.0.1", bad, 100000));
    let wind = json!({"type":"rapid_wind","serial_number":"ST-2","ob":[100000,3.8,90]});
    s.receive("127.0.0.1", wind.clone(), 200000);
    assert!(s.wind.is_null());
    s.receive("127.0.0.1", wind, 100000);
    assert_eq!(s.wind[1], 3.8);
    assert!(s.history.rows.is_empty());
}
