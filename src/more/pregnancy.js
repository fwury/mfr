// The optional pregnancy and childbirth pack, off by default (Settings). The patient is always covered; birth.js has how a birth goes.
const P = 'birth', them = { pack: P, sex: 'female', age: [19, 41] };
export const PREGNANCY = {
  miscarriage: {
    c: ['Miscarriage, with heavy bleeding', 'home quiet', [[3, 'A', 'supine floorSit'], [1, 'V', 'supine']], { ...them, w: 4, weeks: [7, 19], hr: [106, 122], rr: [20, 25], bp: [92, 102], internal: 26, look: { pale: 0.6, wet: 0.4 }, symptom: 'It’s cramping, really low down, and my back aches. And I’m dizzy.', pain: 'Low in my belly, and my lower back.', score: 'Seven.', story: 'I started bleeding, and it won’t stop. I’m pregnant.', hit: 'No. I lay down when I got dizzy.', saw: 'They came out of the bathroom white as a sheet, and had to lie down.', hx: 'No. I’m usually healthy.', meds: 'Just prenatal vitamins.' }],
    d: ['A miscarriage with heavy bleeding. The danger was shock, and they also needed privacy and kindness. Anything with blood or tissue on it goes with them to the hospital.', 'illness', true, 'restDown warm pregWeeks privacy calm', { avoid: ['drink'] }], serious: true,
    pain: ['It built up over a few hours.', 'Lying down helps a little.', 'Cramps, like a really bad period.', 'Into my lower back.', 'Since this morning, and it’s getting worse.'],
  },
  lateBleed: {
    c: ['Bleeding late in pregnancy', 'home quiet crowd', [[3, 'A', 'supine floorSit']], { ...them, w: 3, weeks: [29, 38], hr: [108, 124], rr: [20, 26], bp: [92, 104], internal: 30, look: { pale: 0.6, wet: 0.4 }, symptom: 'There’s blood. A lot of it. I feel faint.', pain: 'Not much, really. Just tight across my belly.', score: 'Two.', story: 'I stood up and there was blood running down my legs. I’m pregnant.', hit: 'No, I sat straight down.', saw: 'They said they were bleeding, and then they had to sit.', hx: 'No.', meds: 'Just prenatal vitamins.' }],
    d: ['Bleeding late in pregnancy. It can be life-threatening for both of them, even without pain. Lying on the left side keeps the weight of the womb off the big blood vessels.', 'illness', true, 'leftSide warm pregWeeks privacy calm', { avoid: ['drink'] }], serious: true,
    pain: ['No, it’s just been there.', 'No, nothing.', 'Tight. It isn’t sharp.', 'No.', 'Maybe twenty minutes.'],
  },
  eclampsia: {
    c: ['Seizure late in pregnancy', 'home quiet crowd', [[1, 'A', 'supine floorSit']], { ...them, w: 3, weeks: [30, 39], hr: [92, 106], bp: [164, 178], look: { flush: 0.3 }, symptom: 'My head’s pounding, and I’m seeing spots.', pain: 'My head. And up here, under my ribs.', score: 'Eight.', story: 'I’ve had this headache all day. Then my eyes went funny. I’m pregnant.', hit: 'No.', saw: 'Their face and hands have been puffy for days. They said they couldn’t see properly.', hx: 'My blood pressure’s been a bit high lately.', meds: 'Just prenatal vitamins.' }],
    d: ['Dangerously high blood pressure late in pregnancy, which led to a seizure. The headache, the spots and the swelling were the warning signs.', 'illness', true, 'pregWeeks calm', { avoid: ['drink'] }], serious: true,
    plan: (r, h) => [h.ev('seize', h.between(r, 110, 240))],
    pain: ['No, it built up all day.', 'Nothing helps.', 'Pounding.', 'Behind my eyes.', 'Since this morning. It’s getting worse.'],
  },
  labour: {
    c: ['Early labour', 'home quiet crowd', [[1, 'A', 'floorSit supine']], { ...them, w: 2, weeks: [37, 41], hr: [88, 104], rr: [18, 24], look: { flush: 0.3 }, symptom: 'They come and go. Every eight minutes, about.', pain: 'All around my belly, and into my back.', score: 'Six, when one comes.', story: 'I think I’m having contractions.', hit: 'No.', saw: 'They keep stopping and holding their belly.', hx: 'No, it’s all been normal.', meds: 'Just prenatal vitamins.' }],
    d: ['Early labour, with contractions far apart and no urge to push. There was time to get to a hospital.', 'illness', 'maybe', 'pregWeeks pregApart pregPush calm', {}], minor: true,
    pain: ['No, they started slowly.', 'Walking around helps.', 'It squeezes, then lets go.', 'Around to my back.', 'About three hours. They’re a little stronger now.'],
  },
  birth: {
    c: ['Childbirth', 'home quiet', [[1, 'A', 'supine']], { ...them, w: 9, weeks: [37, 41], deliver: true, hr: [98, 112], rr: [20, 26], look: { flush: 0.5, wet: 0.5 }, symptom: 'It’s coming. The baby’s coming!', pain: 'Everywhere! My belly, my back!', score: 'Ten!', story: 'My water broke, and now they won’t stop coming.', hit: 'No!', saw: 'Their water broke, and then it all started happening so fast.', hx: 'No, it’s all been normal.', meds: 'Just prenatal vitamins.' }],
    d: ['A baby born before paramedics could get there.', 'illness', true, 'pregWeeks birthReady birthNoPush birthCall birthHand birthNeck birthDry birthCPR birthWrap birthChest birthTime birthBleed birthBag', { avoid: ['drink'] }], serious: true,
    pain: ['It’s been building all day.', 'No! Nothing!', 'It squeezes. I have to push!', 'Into my back.', 'A few hours, and now it’s non-stop.'],
  },
};
