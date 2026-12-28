//! Faces and clothes against the original, see golden/look.mts.
use serde_json::Value;
use std::io::Read;
use zuta_sim::{figure::Look, look::{FABRICS, courier, look}};

fn check(ours: &Look, theirs: &[Value], worst: &mut f64) {
    let n = |k: usize| theirs[k].as_f64().unwrap();
    let who = ours.seed;
    assert_eq!((ours.seed, ours.female as u8 as f64, ours.phone as u8 as f64), (n(0), n(1), n(5)), "seed {who}");
    assert_eq!((ours.scale, ours.width, ours.stride), (n(2), n(3), n(4)), "size of {who}");
    assert_eq!(format!("{:?}", ours.habit).to_lowercase(), theirs[6].as_str().unwrap(), "habit of {who}");
    assert_eq!((ours.colors.len(), theirs.len() - 7), (FABRICS * 4, FABRICS * 4));
    for (i, c) in ours.colors.iter().enumerate() {
        let d = (*c as f64 - n(7 + i)).abs();
        assert!(d < 2e-7, "seed {who}, fabric {} number {}: {c} for {}", i / 4, i % 4, n(7 + i));
        *worst = worst.max(d);
    }
}

#[test]
fn everyone_wears_the_same() {
    let raw = std::fs::read(concat!(env!("CARGO_MANIFEST_DIR"), "/golden/look.json.gz")).expect("run golden/look.mts first");
    let mut text = String::new();
    flate2::read::GzDecoder::new(&raw[..]).read_to_string(&mut text).unwrap();
    let golden: Value = serde_json::from_str(&text).unwrap();
    let rows = |k: &str| golden[k].as_array().unwrap().iter().map(|r| r.as_array().unwrap().clone()).collect::<Vec<_>>();
    let mut worst = 0.;
    for row in rows("people") { check(&look(row[0].as_f64().unwrap()), &row, &mut worst) }
    for row in rows("riders") {
        let mut a = look(row[1].as_f64().unwrap());
        courier(&mut a, row[0].as_f64().unwrap() == 1.);
        check(&a, &row[1..], &mut worst);
    }
    println!("{} people and {} couriers, colours at most {worst:e} apart", rows("people").len(), rows("riders").len());
}
