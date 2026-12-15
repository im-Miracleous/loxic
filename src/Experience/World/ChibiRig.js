import * as THREE from 'three'

/**
 * Shared cached low-poly geometries for chibi body parts so all 9 characters
 * reuse geometry buffers with minimal draw/memory overhead.
 */
let SHARED_GEO = null

function getSharedGeo() {
  if (SHARED_GEO) return SHARED_GEO
  SHARED_GEO = {
    head: new THREE.SphereGeometry(0.255, 12, 10),
    eye: new THREE.SphereGeometry(0.036, 8, 8),
    catchlight: new THREE.SphereGeometry(0.012, 6, 6),
    cheek: new THREE.SphereGeometry(0.036, 8, 6),
    smile: new THREE.TorusGeometry(0.028, 0.008, 6, 10, Math.PI),
    happyEyeArm: new THREE.BoxGeometry(0.044, 0.013, 0.014),
    neck: new THREE.CylinderGeometry(0.062, 0.072, 0.08, 8),
    torso: new THREE.CylinderGeometry(0.145, 0.175, 0.38, 10),
    pelvis: new THREE.SphereGeometry(0.155, 10, 8),
    collar: new THREE.CylinderGeometry(0.115, 0.145, 0.06, 10),
    upperArm: new THREE.CylinderGeometry(0.052, 0.048, 0.22, 8),
    shoulderCap: new THREE.SphereGeometry(0.056, 8, 8),
    hand: new THREE.SphereGeometry(0.062, 8, 8),
    leg: new THREE.CylinderGeometry(0.066, 0.056, 0.24, 8),
    shoe: new THREE.BoxGeometry(0.12, 0.09, 0.18),
    // Hair & accessory primitives
    hairCap: new THREE.SphereGeometry(0.272, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairBack: new THREE.CylinderGeometry(0.24, 0.22, 0.22, 9),
    hairTuft: new THREE.ConeGeometry(0.08, 0.17, 6),
    hairBun: new THREE.IcosahedronGeometry(0.11, 0),
    beret: new THREE.CylinderGeometry(0.22, 0.16, 0.1, 10),
    beretStem: new THREE.CylinderGeometry(0.015, 0.015, 0.05, 6),
    glassesLens: new THREE.BoxGeometry(0.105, 0.072, 0.018),
    glassesBridge: new THREE.BoxGeometry(0.05, 0.014, 0.018),
    visorBand: new THREE.TorusGeometry(0.265, 0.018, 6, 14, Math.PI * 1.15),
    visorShield: new THREE.BoxGeometry(0.32, 0.095, 0.05),
    headphoneBand: new THREE.TorusGeometry(0.275, 0.022, 6, 14, Math.PI),
    headphoneCup: new THREE.CylinderGeometry(0.085, 0.085, 0.055, 10),
    // Props
    phoneBody: new THREE.BoxGeometry(0.08, 0.145, 0.018),
    phoneScreen: new THREE.BoxGeometry(0.066, 0.118, 0.008),
    tabletBody: new THREE.BoxGeometry(0.24, 0.17, 0.018),
    tabletScreen: new THREE.BoxGeometry(0.21, 0.14, 0.008),
    mugBody: new THREE.CylinderGeometry(0.048, 0.042, 0.095, 10),
    mugHandle: new THREE.TorusGeometry(0.026, 0.008, 6, 8, Math.PI),
    gimbalStick: new THREE.CylinderGeometry(0.012, 0.014, 0.18, 6),
    micStick: new THREE.CylinderGeometry(0.014, 0.012, 0.12, 6),
    micHead: new THREE.IcosahedronGeometry(0.036, 0),
    folderBody: new THREE.BoxGeometry(0.22, 0.17, 0.028),
    folderTab: new THREE.BoxGeometry(0.08, 0.03, 0.028),
    scannerHandle: new THREE.BoxGeometry(0.042, 0.11, 0.042),
    scannerHead: new THREE.BoxGeometry(0.055, 0.048, 0.11),
    paletteBoard: new THREE.CylinderGeometry(0.125, 0.125, 0.018, 9),
    paintDot: new THREE.SphereGeometry(0.022, 6, 6),
    stylusShaft: new THREE.CylinderGeometry(0.014, 0.009, 0.24, 6),
    stylusTip: new THREE.ConeGeometry(0.018, 0.05, 6),
    penShaft: new THREE.CylinderGeometry(0.01, 0.008, 0.16, 6),
  }
  return SHARED_GEO
}

const ROLE_PALETTES = {
  Orchestrator: {
    skin: '#f6d1b8',
    hair: '#242938',
    outfit: '#26344d',
    accent: '#ff9338',
    pants: '#1a2233',
    shoes: '#2d3748',
    hairStyle: 'exec',
    accessory: 'earpiece',
  },
  Research: {
    skin: '#f8d7c0',
    hair: '#2b3a4a',
    outfit: '#dbe7f3',
    accent: '#00d8ff',
    pants: '#28364a',
    shoes: '#1f2b3a',
    hairStyle: 'parted',
    accessory: 'arGlasses',
  },
  Writing: {
    skin: '#f4c8ad',
    hair: '#4a2f24',
    outfit: '#d99b38',
    accent: '#ffc947',
    pants: '#3b322c',
    shoes: '#2e241f',
    hairStyle: 'bob',
    accessory: 'beretSpecs',
  },
  Social: {
    skin: '#f7cfb6',
    hair: '#3b1f47',
    outfit: '#e03e88',
    accent: '#fb4fa0',
    pants: '#241e33',
    shoes: '#f1f5f9',
    hairStyle: 'ponytail',
    accessory: 'headphones',
  },
  Filesystem: {
    skin: '#eec3a5',
    hair: '#1f2933',
    outfit: '#2f4550',
    accent: '#00f0aa',
    pants: '#1c2830',
    shoes: '#25333d',
    hairStyle: 'shortNeat',
    accessory: 'visor',
  },
  Creative: {
    skin: '#f6d0ba',
    hair: '#3a2449',
    outfit: '#6d44b8',
    accent: '#b666ff',
    pants: '#27233a',
    shoes: '#342c4a',
    hairStyle: 'wavy',
    accessory: 'artistBeret',
  },
}

const NPC_PALETTES = {
  researchNpc: {
    skin: '#f2cab0',
    hair: '#374151',
    outfit: '#5a738a',
    accent: '#59a9c4',
    pants: '#283442',
    shoes: '#1f2937',
    hairStyle: 'shortNeat',
  },
  writingNpc1: {
    skin: '#f6d3bd',
    hair: '#3f2e26',
    outfit: '#8c7a6b',
    accent: '#c9a66b',
    pants: '#342e2a',
    shoes: '#26211e',
    hairStyle: 'parted',
  },
  writingNpc2: {
    skin: '#e8be9e',
    hair: '#2b2523',
    outfit: '#637062',
    accent: '#b59d6e',
    pants: '#2d332d',
    shoes: '#202420',
    hairStyle: 'bob',
  },
}

/**
 * Builds a complete modular low-poly Chibi character rig with articulated pivots,
 * blinking/expressive face elements, role-specific hair/accessories, and held props.
 */
export function buildChibiRig({ roleId, tier = 'hero', posture = 'standing', npcStyle = null }) {
  const geo = getSharedGeo()
  const materials = []
  const emissiveAccents = []

  const makeMat = (params) => {
    const mat = new THREE.MeshStandardMaterial({
      roughness: 0.72,
      metalness: 0.08,
      ...params,
    })
    materials.push(mat)
    return mat
  }

  const palette =
    tier === 'npc' && npcStyle && NPC_PALETTES[npcStyle]
      ? NPC_PALETTES[npcStyle]
      : ROLE_PALETTES[roleId] || ROLE_PALETTES.Orchestrator

  const skinMat = makeMat({ color: palette.skin, roughness: 0.65 })
  const hairMat = makeMat({ color: palette.hair, roughness: 0.78, flatShading: true })
  const outfitMat = makeMat({ color: palette.outfit, roughness: 0.72, flatShading: true })
  const pantsMat = makeMat({ color: palette.pants, roughness: 0.8 })
  const shoeMat = makeMat({ color: palette.shoes, roughness: 0.65 })
  const darkMat = makeMat({ color: '#141824', roughness: 0.25, metalness: 0.15 })
  const whiteMat = makeMat({ color: '#f8fafc', roughness: 0.45 })
  const blushMat = makeMat({ color: '#ff8ea8', roughness: 0.85, transparent: true, opacity: 0.58 })
  const accentMat = makeMat({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: tier === 'hero' ? 0.55 : 0.12,
    roughness: 0.45,
    flatShading: true,
  })
  if (tier === 'hero') emissiveAccents.push({ mat: accentMat, base: 0.55 })

  const glowScreenMat = makeMat({
    color: palette.accent,
    emissive: palette.accent,
    emissiveIntensity: tier === 'hero' ? 1.05 : 0.2,
    roughness: 0.3,
  })
  if (tier === 'hero') emissiveAccents.push({ mat: glowScreenMat, base: 1.05 })

  const root = new THREE.Group()
  root.name = `Chibi_${roleId}_${tier}`

  const hips = new THREE.Group()
  hips.position.y = posture === 'seated' ? 0.06 : 0.36
  root.add(hips)

  // Pelvis / lower rounded torso base
  const pelvis = new THREE.Mesh(geo.pelvis, pantsMat)
  pelvis.scale.set(1.06, 0.68, 0.9)
  pelvis.position.y = 0.01
  hips.add(pelvis)

  // Legs
  const makeLeg = (sideSign) => {
    const legPivot = new THREE.Group()
    legPivot.position.set(sideSign * 0.088, -0.02, 0.01)

    const legMesh = new THREE.Mesh(geo.leg, pantsMat)
    legMesh.position.y = -0.12
    legPivot.add(legMesh)

    const shoeMesh = new THREE.Mesh(geo.shoe, shoeMat)
    shoeMesh.position.set(0, -0.25, 0.032)
    legPivot.add(shoeMesh)

    if (posture === 'seated') {
      legPivot.rotation.x = -Math.PI * 0.46
      legPivot.position.z = 0.06
      legPivot.position.y = -0.01
    }
    return legPivot
  }

  const legL = makeLeg(1)
  const legR = makeLeg(-1)
  hips.add(legL, legR)

  // Torso
  const torso = new THREE.Group()
  torso.position.y = 0.03
  hips.add(torso)

  const torsoMesh = new THREE.Mesh(geo.torso, outfitMat)
  torsoMesh.position.y = 0.19
  torsoMesh.scale.set(1.04, 1.0, 0.84)
  torso.add(torsoMesh)

  // Collar / shirt trim
  const collarMesh = new THREE.Mesh(geo.collar, tier === 'hero' ? whiteMat : outfitMat)
  collarMesh.position.y = 0.375
  collarMesh.scale.set(1.0, 1.0, 0.86)
  torso.add(collarMesh)

  // Outfit accent detail (tie / trim stripe / lanyard)
  if (tier === 'hero') {
    const stripeGeo = new THREE.BoxGeometry(0.055, 0.24, 0.03)
    const stripe = new THREE.Mesh(stripeGeo, accentMat)
    stripe.position.set(0, 0.21, 0.132)
    torso.add(stripe)
    // Add disposal tracking for tiny custom stripe geometry via userData
    stripe.userData._customGeo = true
  }

  // Arms
  const makeArm = (sideSign) => {
    const armPivot = new THREE.Group()
    armPivot.position.set(sideSign * 0.195, 0.33, 0.0)

    const shoulder = new THREE.Mesh(geo.shoulderCap, outfitMat)
    armPivot.add(shoulder)

    const armMesh = new THREE.Mesh(geo.upperArm, outfitMat)
    armMesh.position.y = -0.11
    armPivot.add(armMesh)

    const handPivot = new THREE.Group()
    handPivot.position.set(0, -0.24, 0)
    const handMesh = new THREE.Mesh(geo.hand, skinMat)
    handPivot.add(handMesh)
    armPivot.add(handPivot)

    return { armPivot, handPivot }
  }

  const { armPivot: armL, handPivot: handL } = makeArm(1)
  const { armPivot: armR, handPivot: handR } = makeArm(-1)
  torso.add(armL, armR)

  // Neck & Head
  const neck = new THREE.Mesh(geo.neck, skinMat)
  neck.position.y = 0.41
  torso.add(neck)

  const head = new THREE.Group()
  head.position.set(0, 0.44, 0)
  torso.add(head)

  const headMesh = new THREE.Mesh(geo.head, skinMat)
  headMesh.position.y = 0.235
  headMesh.scale.set(1.07, 0.94, 0.98)
  head.add(headMesh)

  // Facial features (eyes, catchlights, happy arcs, blush cheeks, smile)
  const eyeGroupNormal = new THREE.Group()
  const eyeGroupHappy = new THREE.Group()
  eyeGroupHappy.visible = false
  head.add(eyeGroupNormal, eyeGroupHappy)

  const eyeMeshes = []
  for (const side of [1, -1]) {
    const eye = new THREE.Mesh(geo.eye, darkMat)
    eye.position.set(side * 0.095, 0.23, 0.232)
    eye.scale.set(0.88, 1.15, 0.55)
    eyeGroupNormal.add(eye)
    eyeMeshes.push(eye)

    const catchlight = new THREE.Mesh(geo.catchlight, whiteMat)
    catchlight.position.set(side * 0.095 + 0.012, 0.248, 0.252)
    eyeGroupNormal.add(catchlight)

    // Happy ^ eye arc
    const arcGroup = new THREE.Group()
    arcGroup.position.set(side * 0.095, 0.232, 0.244)
    const leftBar = new THREE.Mesh(geo.happyEyeArm, darkMat)
    leftBar.position.set(-0.016, 0.005, 0)
    leftBar.rotation.z = 0.55
    const rightBar = new THREE.Mesh(geo.happyEyeArm, darkMat)
    rightBar.position.set(0.016, 0.005, 0)
    rightBar.rotation.z = -0.55
    arcGroup.add(leftBar, rightBar)
    eyeGroupHappy.add(arcGroup)

    // Blush cheek
    const cheek = new THREE.Mesh(geo.cheek, blushMat)
    cheek.position.set(side * 0.148, 0.172, 0.214)
    cheek.scale.set(1.1, 0.6, 0.35)
    head.add(cheek)
  }

  const smile = new THREE.Mesh(geo.smile, darkMat)
  smile.position.set(0, 0.162, 0.236)
  smile.rotation.z = Math.PI
  head.add(smile)

  // Hair styles
  const hairGroup = new THREE.Group()
  hairGroup.position.y = 0.235
  head.add(hairGroup)
  _attachHair(hairGroup, palette.hairStyle, geo, hairMat, accentMat, tier)

  // Hero Accessories & Props
  const props = {}
  if (tier === 'hero') {
    _attachHeroAccessory(head, palette.accessory, geo, darkMat, accentMat, glowScreenMat, outfitMat, materials)
    _attachHeroProps(roleId, handL, handR, root, geo, darkMat, accentMat, glowScreenMat, whiteMat, makeMat, props)
  } else {
    // Minimal passive prop for Writing NPC #2 (pen)
    if (npcStyle === 'writingNpc2') {
      const pen = new THREE.Mesh(geo.penShaft, darkMat)
      pen.position.set(0, -0.02, 0.06)
      pen.rotation.x = Math.PI * 0.38
      handR.add(pen)
      props.pen = pen
    }
  }

  if (tier === 'npc') {
    root.scale.setScalar(0.92)
  }

  // Enable clean shadow casting on solid chibi parts
  root.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true
      child.receiveShadow = true
    }
  })

  const setExpression = (mode = 'normal') => {
    const isHappy = mode === 'happy'
    eyeGroupNormal.visible = !isHappy
    eyeGroupHappy.visible = isHappy
    smile.scale.setScalar(isHappy ? 1.28 : mode === 'focused' ? 0.72 : 1.0)
  }

  const setBlink = (closedAmount) => {
    const scaleY = THREE.MathUtils.lerp(1.15, 0.12, THREE.MathUtils.clamp(closedAmount, 0, 1))
    for (const eye of eyeMeshes) {
      eye.scale.y = scaleY
    }
  }

  const setEmissiveBoost = (boost) => {
    for (const entry of emissiveAccents) {
      entry.mat.emissiveIntensity = entry.base + boost
    }
  }

  const dispose = () => {
    root.traverse((child) => {
      if (child.isMesh && child.userData._customGeo && child.geometry) {
        child.geometry.dispose()
      }
    })
    for (const mat of materials) {
      mat.dispose()
    }
  }

  return {
    root,
    joints: { hips, torso, head, armL, armR, handL, handR, legL, legR },
    props,
    setExpression,
    setBlink,
    setEmissiveBoost,
    dispose,
  }
}

function _attachHair(hairGroup, style, geo, hairMat, accentMat, tier) {
  const cap = new THREE.Mesh(geo.hairCap, hairMat)
  cap.scale.set(1.07, 0.96, 1.02)
  cap.position.y = 0.02
  hairGroup.add(cap)

  // Back hair shell
  const back = new THREE.Mesh(geo.hairBack, hairMat)
  back.position.set(0, -0.04, -0.05)
  back.scale.set(1.08, 0.9, 0.92)
  hairGroup.add(back)

  if (style === 'exec') {
    // Swept-back executive hair crest
    for (let i = -1; i <= 1; i++) {
      const tuft = new THREE.Mesh(geo.hairTuft, hairMat)
      tuft.position.set(i * 0.075, 0.24, 0.12)
      tuft.rotation.x = -0.75
      tuft.rotation.z = -i * 0.22
      tuft.scale.set(0.9, 1.15, 0.9)
      hairGroup.add(tuft)
    }
  } else if (style === 'parted') {
    // Neat side-part bangs
    const bangL = new THREE.Mesh(geo.hairTuft, hairMat)
    bangL.position.set(0.09, 0.12, 0.21)
    bangL.rotation.set(0.45, 0, -0.45)
    bangL.scale.set(1.2, 0.85, 0.6)
    const bangR = new THREE.Mesh(geo.hairTuft, hairMat)
    bangR.position.set(-0.11, 0.13, 0.2)
    bangR.rotation.set(0.42, 0, 0.55)
    bangR.scale.set(1.0, 0.78, 0.6)
    hairGroup.add(bangL, bangR)
  } else if (style === 'bob') {
    // Cozy rounded side locks
    for (const side of [1, -1]) {
      const lock = new THREE.Mesh(geo.hairBun, hairMat)
      lock.position.set(side * 0.23, -0.08, 0.04)
      lock.scale.set(0.65, 1.3, 0.9)
      hairGroup.add(lock)
    }
  } else if (style === 'ponytail') {
    // Energetic high ponytail with accent hair-tie
    const pony = new THREE.Mesh(geo.hairBun, hairMat)
    pony.position.set(0, 0.12, -0.28)
    pony.scale.set(0.95, 1.35, 1.15)
    const tie = new THREE.Mesh(geo.collar, accentMat)
    tie.position.set(0, 0.14, -0.22)
    tie.rotation.x = Math.PI * 0.4
    tie.scale.set(0.55, 0.55, 0.55)
    hairGroup.add(pony, tie)
  } else if (style === 'wavy') {
    // Playful creative bangs & side curls
    for (const side of [1, -1]) {
      const curl = new THREE.Mesh(geo.hairBun, hairMat)
      curl.position.set(side * 0.24, -0.05, 0.02)
      curl.scale.set(0.75, 1.15, 0.95)
      hairGroup.add(curl)
    }
    const ahoge = new THREE.Mesh(geo.hairTuft, hairMat)
    ahoge.position.set(0.04, 0.27, 0.06)
    ahoge.rotation.z = -0.35
    ahoge.scale.set(0.65, 0.95, 0.65)
    hairGroup.add(ahoge)
  } else {
    // shortNeat
    const front = new THREE.Mesh(geo.hairTuft, hairMat)
    front.position.set(0, 0.16, 0.2)
    front.rotation.x = 0.65
    front.scale.set(1.4, 0.6, 0.6)
    hairGroup.add(front)
  }

  if (tier === 'npc') {
    hairGroup.scale.setScalar(0.98)
  }
}

function _attachHeroAccessory(head, type, geo, darkMat, accentMat, glowScreenMat, outfitMat, materials) {
  if (type === 'earpiece') {
    // Sleek glowing comm earpiece on right ear
    const bud = new THREE.Mesh(geo.hand, darkMat)
    bud.scale.set(0.55, 0.72, 0.72)
    bud.position.set(-0.265, 0.21, 0.02)
    const led = new THREE.Mesh(geo.catchlight, glowScreenMat)
    led.scale.setScalar(1.6)
    led.position.set(-0.29, 0.21, 0.04)
    head.add(bud, led)
  } else if (type === 'arGlasses') {
    // Glowing cyan analyst AR glasses
    const frameGroup = new THREE.Group()
    frameGroup.position.set(0, 0.235, 0.258)
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#00d8ff',
      emissive: '#00d8ff',
      emissiveIntensity: 0.5,
      transparent: true,
      opacity: 0.45,
      roughness: 0.15,
    })
    materials.push(lensMat)
    for (const side of [1, -1]) {
      const lens = new THREE.Mesh(geo.glassesLens, lensMat)
      lens.position.set(side * 0.095, 0, 0)
      frameGroup.add(lens)
    }
    const bridge = new THREE.Mesh(geo.glassesBridge, darkMat)
    frameGroup.add(bridge)
    head.add(frameGroup)
  } else if (type === 'beretSpecs') {
    // Cozy amber writer beret + subtle specs
    const beret = new THREE.Mesh(geo.beret, accentMat)
    beret.position.set(0.05, 0.47, -0.02)
    beret.rotation.z = -0.22
    const stem = new THREE.Mesh(geo.beretStem, darkMat)
    stem.position.set(0.06, 0.53, -0.02)
    stem.rotation.z = -0.22
    head.add(beret, stem)

    const bridge = new THREE.Mesh(geo.glassesBridge, darkMat)
    bridge.position.set(0, 0.235, 0.256)
    head.add(bridge)
    for (const side of [1, -1]) {
      const rim = new THREE.Mesh(geo.smile, darkMat)
      rim.position.set(side * 0.095, 0.23, 0.255)
      rim.scale.set(1.65, 1.65, 1.0)
      head.add(rim)
    }
  } else if (type === 'headphones') {
    // Stylish creator over-ear headphones
    const band = new THREE.Mesh(geo.headphoneBand, darkMat)
    band.position.set(0, 0.26, 0.0)
    head.add(band)
    for (const side of [1, -1]) {
      const cup = new THREE.Mesh(geo.headphoneCup, accentMat)
      cup.rotation.z = Math.PI / 2
      cup.position.set(side * 0.275, 0.22, 0.0)
      head.add(cup)
    }
  } else if (type === 'visor') {
    // Archivist glowing mint AR scanner visor
    const band = new THREE.Mesh(geo.visorBand, darkMat)
    band.position.set(0, 0.28, 0.0)
    band.rotation.x = Math.PI / 2
    band.rotation.z = -Math.PI * 0.075
    const shieldMat = new THREE.MeshStandardMaterial({
      color: '#00f0aa',
      emissive: '#00f0aa',
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.55,
      roughness: 0.12,
    })
    materials.push(shieldMat)
    const shield = new THREE.Mesh(geo.visorShield, shieldMat)
    shield.position.set(0, 0.26, 0.25)
    head.add(band, shield)
  } else if (type === 'artistBeret') {
    // Iconic lavender-purple artist beret
    const beret = new THREE.Mesh(geo.beret, accentMat)
    beret.position.set(-0.06, 0.47, -0.02)
    beret.rotation.z = 0.26
    beret.scale.set(1.12, 1.05, 1.12)
    const stem = new THREE.Mesh(geo.beretStem, outfitMat)
    stem.position.set(-0.075, 0.53, -0.02)
    stem.rotation.z = 0.26
    head.add(beret, stem)
  }
}

function _attachHeroProps(
  roleId,
  handL,
  handR,
  root,
  geo,
  darkMat,
  accentMat,
  glowScreenMat,
  whiteMat,
  makeMat,
  props
) {
  if (roleId === 'Orchestrator') {
    // Glowing smartphone held in right hand
    const phone = new THREE.Group()
    const body = new THREE.Mesh(geo.phoneBody, darkMat)
    const screen = new THREE.Mesh(geo.phoneScreen, glowScreenMat)
    screen.position.z = 0.008
    phone.add(body, screen)
    phone.position.set(0.03, -0.02, 0.05)
    phone.rotation.set(0.15, Math.PI * 0.45, 0)
    handR.add(phone)
    props.phone = phone
  } else if (roleId === 'Research') {
    // Floating holographic mini-tablet in left hand
    const tablet = new THREE.Group()
    const body = new THREE.Mesh(geo.tabletBody, darkMat)
    const screen = new THREE.Mesh(geo.tabletScreen, glowScreenMat)
    screen.position.z = 0.009
    tablet.add(body, screen)
    tablet.position.set(0, 0.04, 0.08)
    tablet.rotation.set(-0.55, 0.15, 0)
    handL.add(tablet)
    props.tablet = tablet
  } else if (roleId === 'Writing') {
    // Cozy coffee mug placed cleanly beside desk edge (in local avatar space -> desk is at +Z=0.58, y=0.30 above seat)
    const mug = new THREE.Group()
    const cup = new THREE.Mesh(geo.mugBody, whiteMat)
    const handle = new THREE.Mesh(geo.mugHandle, whiteMat)
    handle.position.set(0.048, 0, 0)
    handle.rotation.z = -Math.PI / 2
    const coffeeMat = makeMat({ color: '#4a2c1d', roughness: 0.4 })
    const coffee = new THREE.Mesh(geo.beretStem, coffeeMat)
    coffee.scale.set(2.6, 0.2, 2.6)
    coffee.position.y = 0.044
    mug.add(cup, handle, coffee)
    mug.position.set(0.32, 0.345, 0.46)
    root.add(mug)
    props.mug = mug
  } else if (roleId === 'Social') {
    // Smartphone gimbal in left hand + mini creator mic in right hand
    const gimbal = new THREE.Group()
    const stick = new THREE.Mesh(geo.gimbalStick, darkMat)
    stick.position.y = 0.07
    const phone = new THREE.Mesh(geo.phoneBody, darkMat)
    phone.position.set(0, 0.18, 0)
    phone.rotation.y = Math.PI * 0.12
    const screen = new THREE.Mesh(geo.phoneScreen, glowScreenMat)
    screen.position.set(0, 0.18, -0.009)
    screen.rotation.y = Math.PI * 0.12
    gimbal.add(stick, phone, screen)
    gimbal.position.set(0, 0.02, 0.06)
    gimbal.rotation.x = 0.22
    handL.add(gimbal)

    const mic = new THREE.Group()
    const micStick = new THREE.Mesh(geo.micStick, darkMat)
    micStick.position.y = 0.05
    const micHead = new THREE.Mesh(geo.micHead, accentMat)
    micHead.position.y = 0.12
    mic.add(micStick, micHead)
    mic.position.set(0, 0.02, 0.04)
    mic.rotation.x = 0.35
    handR.add(mic)
    props.gimbal = gimbal
    props.mic = mic
  } else if (roleId === 'Filesystem') {
    // Glowing mint folder in left hand + optical barcode scanner in right hand
    const folder = new THREE.Group()
    const body = new THREE.Mesh(geo.folderBody, glowScreenMat)
    const tab = new THREE.Mesh(geo.folderTab, accentMat)
    tab.position.set(-0.055, 0.095, 0)
    folder.add(body, tab)
    folder.position.set(0.02, 0.02, 0.08)
    folder.rotation.set(-0.55, -0.25, 0.1)
    handL.add(folder)

    const scanner = new THREE.Group()
    const handle = new THREE.Mesh(geo.scannerHandle, darkMat)
    handle.position.y = 0.02
    const head = new THREE.Mesh(geo.scannerHead, darkMat)
    head.position.set(0, 0.075, 0.03)
    const lens = new THREE.Mesh(geo.catchlight, glowScreenMat)
    lens.scale.set(2.2, 1.4, 0.8)
    lens.position.set(0, 0.075, 0.086)
    scanner.add(handle, head, lens)
    scanner.position.set(0, 0.0, 0.05)
    scanner.rotation.x = 0.25
    handR.add(scanner)
    props.folder = folder
    props.scanner = scanner
  } else if (roleId === 'Creative') {
    // Artist 3D palette in left hand + glowing digital stylus/brush in right hand
    const palette = new THREE.Group()
    const boardMat = makeMat({ color: '#e2d4c0', roughness: 0.75 })
    const board = new THREE.Mesh(geo.paletteBoard, boardMat)
    palette.add(board)
    const dotColors = ['#fb4fa0', '#00d8ff', '#ffc947', '#00f0aa', '#b666ff']
    dotColors.forEach((hex, idx) => {
      const ang = (idx / dotColors.length) * Math.PI * 1.5 - 0.5
      const dotMat = makeMat({ color: hex, emissive: hex, emissiveIntensity: 0.45 })
      const dot = new THREE.Mesh(geo.paintDot, dotMat)
      dot.position.set(Math.cos(ang) * 0.072, 0.015, Math.sin(ang) * 0.072)
      palette.add(dot)
    })
    palette.position.set(0.02, 0.03, 0.08)
    palette.rotation.set(0.35, 0.2, 0.15)
    handL.add(palette)

    const stylus = new THREE.Group()
    const shaft = new THREE.Mesh(geo.stylusShaft, darkMat)
    shaft.position.y = 0.06
    const tip = new THREE.Mesh(geo.stylusTip, glowScreenMat)
    tip.position.y = 0.195
    stylus.add(shaft, tip)
    stylus.position.set(0, 0.01, 0.06)
    stylus.rotation.x = Math.PI * 0.42
    handR.add(stylus)
    props.palette = palette
    props.stylus = stylus
  }
}
