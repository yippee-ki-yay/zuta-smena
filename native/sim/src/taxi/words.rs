//! Every line said in the cab, and where taxis stop. data/taxi.json is written
//! by golden/taxi.mts from the web game's tables.
use serde::Deserialize;
use std::{collections::HashMap, sync::{LazyLock, OnceLock}};

/// The name of something said or heard in the cab, which is also the name of its recording.
pub type Line = &'static str;
pub type Talk = Vec<Line>;

#[derive(Deserialize, Clone, Debug, PartialEq)]
pub struct TaxiStop {
    pub id: &'static str, pub title: &'static str, pub street: &'static str,
    pub x: f64, pub z: f64, pub heading: f64, pub district: &'static str,
    /// How the rider names it.
    pub line: Line,
}
impl TaxiStop {
    pub fn name(&self) -> &'static str { self.title.split(" · ").next().unwrap_or(self.title) }
}
#[derive(Deserialize)]
#[serde(bound(deserialize = "'de: 'static"))]
pub struct Tables {
    pub stops: Vec<TaxiStop>,
    pub items: Vec<super::catalogue::Item>,
    pub cars: Vec<super::catalogue::Item>,
    pub leagues: Vec<super::betting::League>,
    pub roles: Vec<super::cast::Role>,
    /// Small talk any rider may start, the subjects of each of the four, and the driver's own stories.
    pub chats: Vec<Talk>,
    pub own: HashMap<&'static str, Vec<Talk>>,
    pub tales: Vec<Talk>,
    pub remarks: HashMap<&'static str, Vec<Line>>,
    /// Openings that the other one reacts to.
    pub react: Vec<Line>,
    /// Remarks on the driving, in order.
    pub driving: Vec<Line>,
}
pub static TABLES: LazyLock<Tables> = LazyLock::new(|| serde_json::from_str(include_str!("../../data/taxi.json")).expect("data/taxi.json"));
/// Each line's caption, what is said, and what a man says if that differs.
static SCRIPT: LazyLock<HashMap<String, Vec<String>>> = LazyLock::new(|| {
    let mut all = HashMap::new();
    for part in [include_str!("../../../../src/taxi/dialogue.json"), include_str!("../../../../src/taxi/driving-lines.json"), include_str!("../../../../src/taxi/cast.json")] {
        all.extend(serde_json::from_str::<HashMap<String, Vec<String>>>(part).expect("the script"));
    }
    all
});
static OPEN: OnceLock<Vec<TaxiStop>> = OnceLock::new();
/// Take calls only to and from these stops, while the rest of the city is not there. Works once.
pub fn open_only(open: impl Fn(&TaxiStop) -> bool) { let _ = OPEN.set(TABLES.stops.iter().filter(|s| open(s)).cloned().collect()); }
/// Every stop that riders call from.
pub fn stops() -> &'static [TaxiStop] { OPEN.get().unwrap_or(&TABLES.stops) }
pub fn stop(id: &str) -> Option<&'static TaxiStop> { TABLES.stops.iter().find(|s| s.id == id) }
pub fn caption(line: &str) -> Option<&'static str> { SCRIPT.get(line).map(|l| l[0].as_str()) }
/// The script's own copy of a name that was put together.
pub fn known(line: &str) -> Line { SCRIPT.get_key_value(line).unwrap_or_else(|| panic!("nobody says {line}")).0 }
/// How long a caption stays up when there is nothing to hear.
pub fn reading(line: &str) -> f64 { 1.5 + SCRIPT.get(line).map_or(0, |l| l[1].encode_utf16().count()) as f64 / 13. }
/// A sound in the cab. It has no caption.
pub fn is_effect(line: &str) -> bool { line.starts_with("fx-") }
pub fn of_driver(line: &str) -> bool { line.starts_with("d-") }
/// Four riders take turns in the back, each with a voice of their own.
pub fn character(id: i64, female: bool) -> &'static str {
    match (female, id.div_euclid(4) % 2 != 0) { (true, false) => "f", (true, true) => "f2", (false, false) => "m", (false, true) => "m2" }
}
/// The recording of a line in public/audio/dialogue, without its ending.
pub fn recording(id: i64, female: bool, line: &str) -> String {
    let own = of_driver(line) || is_effect(line) || TABLES.roles.iter().any(|r| line.strip_prefix(r.id).is_some_and(|l| l.starts_with('-'))) || TABLES.driving.contains(&line);
    if own { line.into() } else { format!("{}-{line}", character(id, female)) }
}
