//! House walls as masonry.wesl wants them: how old a landmark looks and how the
//! pavement falls along it. What its meshes do not say is found in marks.rs.
use bevy::{prelude::*, render::storage::ShaderBuffer};

/// Houses by looks, 0 kept up to 7 crumbling. The rest get 3 to 5 by chance.
pub fn age(id: &str) -> u32 {
    const KEPT: [&str; 17] = [
        "beogradjanka", "kolar-centar", "kolar-trg", "nusic-centre", "press-euro", "press-grmec", "slavija-ne-hilton",
        "slavija-nw-plaza", "slavija-nw-kings", "slavija-ne-lab", "metropol", "terazije-east-square", "royal-new",
        "parliament", "moskva", "nemanjina-vlada", "old-biblioteka",
    ];
    const WORN: [&str; 16] = [
        "press-skadarska", "press-petar", "press-kiki", "press-radio", "nusic-aroma", "nusic-sun", "madera-vulkan",
        "madera-maxi", "nemanjina-labour", "nemanjina-railway", "kolar-odd", "slavija-ne-corner", "bulevar-17",
        "kolar-batinjol", "slavija-east-maikhana", "terazije-east-27",
    ];
    if KEPT.contains(&id) {
        1
    } else if WORN.contains(&id) {
        7
    } else {
        3 + id.bytes().map(u32::from).sum::<u32>() % 3
    }
}

/// The landmarks for the shader, two entries each: foot and code, then the
/// pavement below it as a plane, since streets fall by metres along one front,
/// with its age. What stands behind them belongs to rooms.rs.
#[derive(Resource)]
pub struct Plots {
    pub sites: Vec<Vec4>,
    pub plots: Vec<Option<Rect>>,
    pub buffer: Handle<ShaderBuffer>,
}

/// Fit the planes once the lie of the land is known.
pub fn level(mut commands: Commands, land: Res<Plots>, town: Res<crate::drive::Town>, mut buffers: ResMut<Assets<ShaderBuffer>>) {
    let mut all = land.sites.clone();
    for (site, plot) in all.chunks_exact_mut(2).zip(&land.plots) {
        let Some(plot) = plot else { continue };
        let foot = site[0];
        const N: i32 = 12;
        let points: Vec<Vec3> = (0..N * N)
            .map(|i| {
                let k = Vec2::new((i % N) as f32, (i / N) as f32) / (N - 1) as f32;
                let p = plot.min + plot.size() * k;
                let y = town.roads.land.at(p.x as f64, p.y as f64) as f32 + 0.115;
                Vec3::new(p.x, y, p.y) - foot.truncate()
            })
            .collect();
        // Least squares on an even grid: both slopes stand on their own.
        let mean = points.iter().sum::<Vec3>() / points.len() as f32;
        let (mut up, mut across) = (Vec2::ZERO, Vec2::splat(1e-3));
        for p in &points {
            let d = *p - mean;
            up += Vec2::new(d.x, d.z) * d.y;
            across += Vec2::new(d.x * d.x, d.z * d.z);
        }
        let slope = up / across;
        site[1] = Vec4::new(slope.x, slope.y, mean.y - slope.dot(Vec2::new(mean.x, mean.z)), site[1].w);
    }
    buffers.insert(&land.buffer, ShaderBuffer::from(all)).unwrap();
    commands.remove_resource::<Plots>();
}
