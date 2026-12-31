//! The words on the glass: the phone with the fare on it, what is said in the
//! cab, and the speed. From src/taxi/phone-screen.ts and src/hud.ts.
use crate::{Args, drive::Taxi, ink::{SUN, Sheet}, work::Work};
use bevy::prelude::*;
use zuta_sim::{
    navigation::{Direction, length_label},
    taxi::{Duty, TaxiShift, cast::role, catalogue::{grouped, rsd}, ledger::REBUILD_PRICE, reputation::standing_line},
};

#[derive(Component)] pub struct Speed;
#[derive(Component)] pub struct State;
#[derive(Component)] pub struct Pace;
#[derive(Component)] pub struct Phone;
#[derive(Component)] pub struct Strip;
#[derive(Component)] pub struct Note;
#[derive(Component)] pub struct Over;

#[derive(Resource)]
pub struct Style { display: Handle<Font>, plain: Handle<Font>, arrows: [Handle<Image>; 5], stars: [Handle<Image>; 2] }

const SUNNY: Color = Color::srgb(1., 0.792, 0.212);
const MILK: Color = Color::srgb(1., 0.992, 0.957);
const INK: Color = Color::srgb(0.067, 0.098, 0.145);
const DIM: Color = Color::srgb(0.392, 0.439, 0.482);
const PALE: Color = Color::srgb(0.753, 0.808, 0.847);
const HOT: Color = Color::srgb(1., 0.459, 0.322);
const RUST: Color = Color::srgb(0.675, 0.2, 0.149);
const GREEN: Color = Color::srgb(0.09, 0.439, 0.29);
const MINT: Color = Color::srgb(0.49, 0.949, 0.745);

/// One line of the phone. The whole card is compared, and built anew when it differs.
#[derive(Clone, Debug, PartialEq)]
enum Row {
    /// Left and right, in this size.
    Pair(String, String, f32, Color, Color),
    Text(String, f32, Color),
    Big(String, f32, Color),
    /// Full to here.
    Bar(u8, Color),
    Turn(usize, String, String),
    Stars(u8),
    Keys(Vec<(&'static str, String, bool)>),
    Gap(f32),
}
#[derive(Clone, Debug, Default, PartialEq)]
pub struct Card { dark: bool, rows: Vec<Row> }

fn shown(args: &Args) -> bool { args.shot.is_none() || args.window || std::env::var_os("ZS_WORK").is_some() }
pub fn setup(mut commands: Commands, args: Res<Args>, assets: Res<AssetServer>, mut images: ResMut<Assets<Image>>) {
    let arrow = |s: Sheet| s.print(UVec2::splat(64), 1.);
    let line = |points: &[&[[f32; 2]]]| arrow(points.iter().fold(Sheet::default(), |s, p| s.stroke(SUN, 7.5, p)));
    let star = |on: bool| {
        let corners: Vec<[f32; 2]> = (0..10).map(|k| {
            let (a, r) = (k as f32 * std::f32::consts::PI / 5., if k % 2 == 0 { 29. } else { 12.5 });
            [32. + r * a.sin(), 34. - r * a.cos()]
        }).collect();
        Sheet::default().polygon(if on { [216, 138, 2] } else { [205, 208, 206] }, &corners).print(UVec2::splat(64), 1.)
    };
    let left = [line(&[&[[46., 55.], [46., 25.], [12., 25.]], &[[26., 10.], [12., 25.], [26., 40.]]]), line(&[&[[18., 55.], [18., 25.], [52., 25.]], &[[38., 10.], [52., 25.], [38., 40.]]])];
    let more = [
        line(&[&[[32., 56.], [32., 10.]], &[[15., 28.], [32., 10.], [49., 28.]]]),
        line(&[&[[46., 55.], [46., 24.], [38., 12.], [24., 12.], [16., 24.], [16., 44.]], &[[5., 34.], [16., 46.], [27., 34.]]]),
        line(&[&[[20., 56.], [20., 10.], [52., 10.], [52., 32.], [20., 32.]]]),
    ];
    let mut all = left.into_iter().chain(more).map(|i| images.add(i));
    let arrows = std::array::from_fn(|_| all.next().expect("five arrows"));
    drop(all);
    commands.insert_resource(Style { display: assets.load("fonts/BarlowCondensed-Bold.ttf"), plain: assets.load("fonts/Manrope.ttf"), arrows, stars: [false, true].map(|on| images.add(star(on))) });
    if !shown(&args) { return }
    let corner = |node: Node| Node { position_type: PositionType::Absolute, ..node };
    commands.spawn((
        Node { right: px(26), bottom: px(26), flex_direction: FlexDirection::Column, align_items: AlignItems::End, padding: UiRect::axes(px(20), px(12)), border_radius: BorderRadius::all(px(20)), ..corner(default()) },
        BackgroundColor(INK.with_alpha(0.8)),
    )).with_children(|p| {
        p.spawn((Speed, Text::default()));
        p.spawn((State, Text::default()));
    });
    commands.spawn((Pace, Text::default(), TextColor(Color::srgba(1., 1., 1., 0.65)), corner(Node { left: px(16), top: px(12), ..default() })));
    commands.spawn((Phone, Card::default_node(), BackgroundColor(INK)));
    // What is said in the cab, along the bottom.
    commands.spawn((Strip, corner(Node { left: px(372), right: px(218), bottom: px(40), justify_content: JustifyContent::Center, ..default() })));
    commands.spawn((Note, corner(Node { width: percent(100), top: px(52), justify_content: JustifyContent::Center, ..default() })));
    commands.spawn((Over, GlobalZIndex(1), corner(Node { width: percent(100), height: percent(100), justify_content: JustifyContent::Center, align_items: AlignItems::Center, ..default() })));
}
impl Card {
    fn default_node() -> Node {
        Node {
            position_type: PositionType::Absolute, left: px(26), bottom: px(26), width: px(330), flex_direction: FlexDirection::Column, row_gap: px(5),
            padding: UiRect::axes(px(20), px(16)), border_radius: BorderRadius::all(px(20)), ..default()
        }
    }
}

fn header(t: &TaxiShift, rows: &mut Vec<Row>, dark: bool) {
    let countdown = t.active() && !t.locked() && !t.walkout;
    let (cash, plain) = (if dark { SUNNY } else { DIM }, if dark { MILK } else { INK });
    if !countdown { return rows.push(Row::Pair("VOZI".into(), rsd(t.book.dinars), 27., plain, cash)) }
    let relaxed = !t.pickup() && t.fare.relaxed;
    let warning = (t.pickup() || t.fare.urgent) && t.remaining < 16.;
    rows.push(Row::Pair("VOZI".into(), t.time_label(), 27., plain, if relaxed { MINT } else if warning { HOT } else { SUNNY }));
    if !relaxed { rows.push(Row::Bar((t.remaining / t.budget * 100.).clamp(0., 100.) as u8, if warning { HOT } else { SUNNY })) }
}
fn metres(m: f64) -> String { if m.is_finite() { length_label(m) } else { "Finding route…".into() } }
fn card(t: &TaxiShift, place: &str) -> Card {
    let (a, mut rows) = (&t.fare, vec![]);
    let text = |s: String, size: f32, c: Color| Row::Text(s, size, c);
    match t.stage {
        Duty::Offer => {
            header(t, &mut rows, false);
            rows.push(Row::Pair(a.name.into(), format!("{} RSD", grouped(a.quote.price)), 25., INK, INK));
            rows.push(text(a.pickup.title.into(), 17., INK));
            rows.push(text(format!("→ {}", a.drop.title), 17., INK));
            let tag = a.cast.and_then(role).map_or(if a.premium { "Premium" } else { "" }, |r| r.tag);
            let c = if a.urgent { RUST } else if a.relaxed { GREEN } else if tag.is_empty() { DIM } else { Color::srgb(0.604, 0.384, 0.) };
            rows.push(text([length_label(a.quote.distance), t.time_label(), tag.into()].into_iter().filter(|s| !s.is_empty()).collect::<Vec<_>>().join("  ·  "), 15., c));
            rows.push(Row::Keys(vec![("Enter", "Accept".into(), true), ("Backspace", "Skip".into(), false)]));
            Card { dark: false, rows }
        }
        Duty::Receipt | Duty::Missed => {
            header(t, &mut rows, false);
            if t.stage == Duty::Receipt {
                rows.push(Row::Pair("Trip complete".into(), format!("+{}", grouped(t.charge + t.tip)), 29., INK, INK));
                rows.push(Row::Stars(t.stars as u8));
                let (late, extras) = (t.late_fee(), t.tip - t.driving_tip);
                rows.push(text(format!("Fare {}{}", t.charge + late, if late > 0 { format!("  ·  Late −{late}") } else { String::new() }), 15., DIM));
                let tips = if t.driving_tip > 0 { format!("Good driving +{}{}", t.driving_tip, if extras > 0 { format!("  ·  Extras +{extras}") } else { String::new() }) } else { format!("Tip {}", t.tip) };
                rows.push(text(tips, 15., if t.tip > 0 { GREEN } else { DIM }));
                rows.push(text(if !t.promoted.is_empty() { format!("You are now {}", t.promoted) } else if let Some(act) = &t.act { act.result() }
                    else if t.story.bonus > 0 { format!("Includes {} RSD bonus", t.story.bonus) } else { format!("{}  ·  {}", t.book.tier().name, standing_line(t.book.reputation)) }, 15., INK));
            } else {
                rows.push(Row::Big("Ride missed".into(), 29., INK));
                rows.push(text(t.reason.into(), 16., RUST));
                rows.push(text(if t.deserted() { format!("{} has left", a.name) } else { "No fare charged".into() }, 15., DIM));
            }
            rows.push(Row::Keys(vec![("Enter", t.prompt().into(), true)]));
            Card { dark: false, rows }
        }
        Duty::Off => {
            header(t, &mut rows, false);
            rows.push(text(place.into(), 18., INK));
            rows.push(if t.outside { text("No fares here".into(), 15., DIM) } else { Row::Keys(vec![("Enter", "Find a fare".into(), true)]) });
            Card { dark: false, rows }
        }
        Duty::Wrecked => {
            header(t, &mut rows, false);
            rows.push(Row::Big("Shift over".into(), 29., INK));
            rows.push(text("Taxi out of service".into(), 16., RUST));
            rows.push(text(format!("{}  ·  Fares completed  {}", t.book.tier().name, t.book.rides), 15., INK));
            Card { dark: false, rows }
        }
        _ => {
            header(t, &mut rows, true);
            let step = t.rides.step.as_ref();
            let imminent = t.approach_distance() < 48.;
            let arrow = if imminent { 4 } else { match step.map(|s| s.direction) {
                Some(Direction::Left | Direction::SlightLeft) => 0, Some(Direction::Right | Direction::SlightRight) => 1,
                Some(Direction::UTurn | Direction::Circle) => 3, Some(Direction::Destination) => 4, _ => 2,
            } };
            let (street, small) = if t.walkout { (t.stop_text(), "Time ran out".into()) } else if t.locked() { (t.stop_text(), "Please wait".into()) }
                else if imminent { (t.stop_text(), format!("{} m", t.approach_distance().round())) }
                else { step.map_or((t.stop_text(), "At the curb".into()), |s| (if s.street.is_empty() { t.stop_text() } else { s.street.to_string() }, length_label(s.distance))) };
            rows.push(Row::Turn(arrow, street, small));
            if t.stage == Duty::Riding && !t.walkout {
                if t.story.active() { rows.push(text(t.story.label(), 15., SUNNY)) }
                if let Some(act) = &t.act {
                    let c = if act.alarm { HOT } else { SUNNY };
                    rows.push(text(format!("{}{}", act.hint(), if act.open() { "  ·  9" } else { "" }), 16., c));
                    rows.push(text(act.detail(), 13., PALE));
                    rows.push(Row::Bar((act.level * 100.).clamp(0., 100.) as u8, c));
                }
            }
            rows.push(Row::Gap(3.));
            let what = if t.walkout { "NO FARE" } else if t.keys() { "KEYS" } else if t.locked() { if t.stage == Duty::Boarding { "DOOR OPEN" } else { "ARRIVED" } }
                else if t.pickup() { "PICKUP" } else if t.via().is_some() { "VIA" } else { "DROP-OFF" };
            rows.push(Row::Pair(what.into(), a.name.into(), 19., SUNNY, PALE));
            rows.push(text(t.target().map_or(place, |p| p.title).into(), 18., MILK));
            let left = step.map_or(t.approach_distance(), |s| s.remaining);
            let sub = if t.walkout { format!("{} has had enough", a.name) } else if t.locked() { "Please wait".into() } else if imminent { t.stop_text() } else { format!("{} away", metres(left)) };
            let tip = if t.stage == Duty::Riding && !t.walkout && !t.locked() { format!("Driving +{}", t.projected_tip()) } else { String::new() };
            rows.push(Row::Pair(sub, tip, 15., if t.at_curb { MINT } else { PALE }, MINT));
            Card { dark: true, rows }
        }
    }
}

impl Style {
    fn font(&self, display: bool, size: f32, color: Color) -> (TextFont, TextColor) {
        let font = if display { &self.display } else { &self.plain };
        (TextFont { font: font.clone().into(), font_size: FontSize::Px(size), weight: FontWeight(if display { 700 } else { 750 }), ..default() }, TextColor(color))
    }
    fn row(&self, p: &mut ChildSpawnerCommands, row: &Row, dark: bool) {
        let line = |justify| Node { justify_content: justify, align_items: AlignItems::Center, column_gap: px(10), ..default() };
        match row {
            Row::Pair(a, b, size, ca, cb) => {
                p.spawn(line(JustifyContent::SpaceBetween)).with_children(|p| {
                    p.spawn((Text::new(a), self.font(*size > 16., *size, *ca)));
                    p.spawn((Text::new(b), self.font(*size > 16., *size, *cb)));
                });
            }
            Row::Text(s, size, c) => { p.spawn((Text::new(s), self.font(false, *size, *c))); }
            Row::Big(s, size, c) => { p.spawn((Text::new(s), self.font(true, *size, *c))); }
            Row::Bar(full, c) => {
                p.spawn((Node { height: px(6), border_radius: BorderRadius::all(px(3)), ..default() }, BackgroundColor(Color::srgb(0.263, 0.302, 0.337))))
                    .with_child((Node { width: percent(*full as f32), height: percent(100), border_radius: BorderRadius::all(px(3)), ..default() }, BackgroundColor(*c)));
            }
            Row::Turn(arrow, street, small) => {
                p.spawn(line(JustifyContent::FlexStart)).with_children(|p| {
                    p.spawn((ImageNode::new(self.arrows[*arrow].clone()), Node { width: px(44), height: px(44), flex_shrink: 0., ..default() }));
                    p.spawn(Node { flex_direction: FlexDirection::Column, ..default() }).with_children(|p| {
                        p.spawn((Text::new(street), self.font(false, 18., MILK)));
                        p.spawn((Text::new(small), self.font(true, 19., SUNNY)));
                    });
                });
            }
            Row::Stars(n) => {
                p.spawn(line(JustifyContent::FlexStart)).with_children(|p| for k in 0..5 {
                    p.spawn((ImageNode::new(self.stars[(k < *n) as usize].clone()), Node { width: px(27), height: px(27), margin: UiRect::right(px(-6)), ..default() }));
                });
            }
            Row::Keys(all) => {
                p.spawn(Node { margin: UiRect::top(px(6)), ..line(JustifyContent::FlexStart) }).with_children(|p| for (key, what, main) in all {
                    p.spawn((Node { column_gap: px(8), align_items: AlignItems::Center, padding: UiRect::axes(px(12), px(7)), border_radius: BorderRadius::all(px(12)), ..default() },
                        BackgroundColor(if *main { SUNNY } else { Color::srgb(0.89, 0.898, 0.894) }))).with_children(|p| {
                        p.spawn((Text::new(*key), self.font(false, 11., if dark { INK } else { DIM })));
                        p.spawn((Text::new(what), self.font(true, 19., INK)));
                    });
                });
            }
            Row::Gap(h) => { p.spawn(Node { height: px(*h), ..default() }); }
        }
    }
}
#[allow(clippy::too_many_arguments)]
pub fn phone(
    mut commands: Commands, style: Res<Style>, work: Res<Work>,
    phone: Option<Single<Entity, With<Phone>>>, strip: Option<Single<Entity, With<Strip>>>, note: Option<Single<Entity, With<Note>>>, over: Option<Single<Entity, With<Over>>>,
    // What the boxes hold, to build one anew only when that changes.
    mut last: Local<(Card, String, String, bool)>,
) {
    let (Some(phone), Some(strip), Some(note), Some(over)) = (phone, strip, note, over) else { return };
    let t = &work.shift;
    let now = card(t, &work.place);
    if now != last.0 {
        commands.entity(*phone).insert(BackgroundColor(if now.dark { INK.with_alpha(0.95) } else { MILK })).despawn_children().with_children(|p| for row in &now.rows { style.row(p, row, now.dark) });
        last.0 = now;
    }
    // A pill of dark glass with one line in it, or nothing.
    let pill = |commands: &mut Commands, at: Entity, who: &str, words: &str, size: f32| {
        commands.entity(at).despawn_children();
        if words.is_empty() { return }
        commands.entity(at).with_children(|p| {
            p.spawn((Node { flex_direction: FlexDirection::Column, align_items: AlignItems::Center, padding: UiRect::axes(px(20), px(10)), border_radius: BorderRadius::all(px(16)), ..default() }, BackgroundColor(INK.with_alpha(0.86)))).with_children(|p| {
                if !who.is_empty() { p.spawn((Text::new(who), style.font(true, 17., SUNNY))); }
                p.spawn((Text::new(words), style.font(false, size, MILK), TextLayout::justify(Justify::Center)));
            });
        });
    };
    let said = if t.message_for > 0. && !t.wrecked() { format!("{}\n{}", if t.driver_speaking { "You" } else { t.fare.name }, t.message) } else { String::new() };
    if said != last.1 {
        let (who, words) = said.split_once('\n').unwrap_or_default();
        pill(&mut commands, *strip, who, words, 20.);
        last.1 = said;
    }
    let words = if work.note.1 > 0. && !work.done_for() { work.note.0.clone() } else { String::new() };
    if words != last.2 { pill(&mut commands, *note, "", &words, 17.); last.2 = words }
    if work.done_for() != last.3 {
        last.3 = work.done_for();
        commands.entity(*phone).insert(if last.3 { Visibility::Hidden } else { Visibility::Inherited });
        commands.entity(*over).despawn_children();
        if !last.3 { return }
        let b = &t.book;
        let (what, about) = if b.can_revive() { ("Use a life".to_string(), "The same car on the same street, with the same ride.".to_string()) }
            else if b.can_rebuild() { (format!("Rebuild the car · {}", rsd(REBUILD_PRICE)), "The shift and its cash carry on.".into()) }
            else if let Some(c) = &b.checkpoint { ("Start again".into(), format!("From your last save: {} rides, {}.", c.rides, rsd(c.dinars))) }
            else { ("Start again".into(), "Every third ride saves the shift.".into()) };
        commands.entity(*over).with_children(|p| {
            p.spawn((Node { flex_direction: FlexDirection::Column, align_items: AlignItems::Center, row_gap: px(8), padding: UiRect::axes(px(44), px(28)), border_radius: BorderRadius::all(px(26)), ..default() }, BackgroundColor(INK.with_alpha(0.93)))).with_children(|p| {
                p.spawn((Text::new("GET REKT"), style.font(true, 76., SUNNY)));
                p.spawn((Text::new(about), style.font(false, 17., MILK)));
                style.row(p, &Row::Keys(vec![("Enter", what, true)]), false);
            });
        });
    }
}

pub fn write(
    time: Res<Time<Real>>,
    taxi: Res<Taxi>,
    style: Res<Style>,
    work: Res<Work>,
    mut lines: Query<(&mut Text, &mut TextFont, &mut TextColor, Has<Speed>, Has<State>), Or<(With<Speed>, With<State>, With<Pace>)>>,
    mut mean: Local<f32>,
    mut since: Local<f32>,
) {
    *mean += (time.delta_secs() - *mean) * 0.05;
    *since += time.delta_secs();
    if *since < 0.1 && lines.iter().all(|l| !l.0.is_empty()) { return }
    *since = 0.;
    let (s, b) = (&taxi.state, &work.shift.book);
    for (mut t, mut font, mut color, speed, state) in &mut lines {
        if t.0.is_empty() { (*font, *color) = if speed { style.font(true, 40., SUNNY) } else if state { style.font(false, 14., PALE) } else { style.font(false, 12.5, MILK.with_alpha(0.7)) } }
        let gear = match s.gear { -1 => "R".into(), 0 => "N".into(), g => g.to_string() };
        let words = if speed { format!("{:.0} km/h  {gear}", s.speed.abs() * 3.6) }
            else if state { format!("Car {}%  ·  Nitro {:.0} s", b.condition(), b.nitro.ceil()) }
            else { format!("{:.0} fps\nWASD drive  Space handbrake  Shift nitro  H horn  C cabin  B look back\nF repair  K radio  T time of day  Y rain  G graphics  R back to the street  drag to look", 1. / mean.max(1e-4)) };
        if t.0 != words { t.0 = words }
    }
}
