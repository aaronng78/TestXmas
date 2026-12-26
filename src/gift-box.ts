import * as ecs from '@8thwall/ecs'

const GIFT_OPENED_EVENT = 'gift-opened'

interface GiftBoxState {
  baseGroup: ecs.Eid
  lidPivot: ecs.Eid
  innerGlow: ecs.Eid
  innerLight: ecs.Eid
  treeGroup: ecs.Eid
  orbitTextGroup: ecs.Eid
  starGroup: ecs.Eid
  starHalo: ecs.Eid
  ornaments: { eid: ecs.Eid; baseColor: { r: number; g: number; b: number }; phase: number }[]
  openProgress: number
  elapsed: number
  isOpening: boolean
  isOpen: boolean
  bannerShown: boolean
  triggerOpen: (e?: any) => void
  onPointerDown: (e: PointerEvent) => void
}

const giftBoxMap = new Map<ecs.Eid, GiftBoxState>()

const GiftBox = ecs.registerComponent({
  name: 'gift-box',
  schema: {},
  add: (world, component) => {
    const rootEid = component.eid

    // Helper to create a child primitive entity
    const createPart = (
      parent: ecs.Eid,
      geometry: Record<string, any>,
      type: 'box' | 'cylinder' | 'cone' | 'sphere' | 'torus' | 'tetrahedron',
      color: { r: number; g: number; b: number },
      pos: [number, number, number],
      scale: [number, number, number] = [1, 1, 1],
      opts: {
        metalness?: number
        roughness?: number
        emissiveIntensity?: number
        unlit?: boolean
        opacity?: number
        forceTransparent?: boolean
        castShadow?: boolean
        receiveShadow?: boolean
      } = {},
      rot?: [number, number, number]
    ) => {
      const part = world.createEntity()
      world.setParent(part, parent)
      ecs.Position.set(world, part, { x: pos[0], y: pos[1], z: pos[2] })
      ecs.Scale.set(world, part, { x: scale[0], y: scale[1], z: scale[2] })
      if (rot) {
        const q = ecs.math.quat.pitchYawRollRadians(ecs.math.vec3.xyz(rot[0], rot[1], rot[2]))
        ecs.Quaternion.set(world, part, { x: q.x, y: q.y, z: q.z, w: q.w })
      }

      if (type === 'box') ecs.BoxGeometry.set(world, part, geometry as any)
      else if (type === 'cylinder') ecs.CylinderGeometry.set(world, part, geometry as any)
      else if (type === 'cone') ecs.ConeGeometry.set(world, part, geometry as any)
      else if (type === 'sphere') ecs.SphereGeometry.set(world, part, geometry as any)
      else if (type === 'torus') ecs.TorusGeometry.set(world, part, geometry as any)
      else if (type === 'tetrahedron') ecs.TetrahedronGeometry.set(world, part, geometry as any)

      if (opts.unlit) {
        ecs.UnlitMaterial.set(world, part, {
          r: color.r,
          g: color.g,
          b: color.b,
          forceTransparent: opts.forceTransparent ?? false,
          opacity: opts.opacity ?? 1,
        })
      } else {
        ecs.Material.set(world, part, {
          r: color.r,
          g: color.g,
          b: color.b,
          metalness: opts.metalness ?? 0.2,
          roughness: opts.roughness ?? 0.4,
          emissiveIntensity: opts.emissiveIntensity ?? 0,
          forceTransparent: opts.forceTransparent ?? false,
          opacity: opts.opacity ?? 1,
        })
      }

      if (opts.castShadow) {
        ecs.Shadow.set(world, part, { castShadow: true, receiveShadow: opts.receiveShadow ?? false })
      }
      return part
    }

    const red = { r: 210, g: 24, b: 36 }
    const darkRed = { r: 120, g: 12, b: 18 }
    const gold = { r: 255, g: 205, b: 45 }
    const darkGreen = { r: 18, g: 112, b: 44 }
    const midGreen = { r: 24, g: 138, b: 56 }
    const lightGreen = { r: 32, g: 158, b: 64 }
    const trunkBrown = { r: 92, g: 56, b: 28 }

    const boxSize = 1.4
    const boxHeight = 1.1
    const wallThick = 0.08
    const half = boxSize / 2
    const wallOffset = half - wallThick / 2

    // 1. Hollow Giant Gift Box Base (so you see inside as the tree rises out!)
    const baseGroup = world.createEntity()
    world.setParent(baseGroup, rootEid)

    // Floor
    createPart(baseGroup, { width: boxSize, height: wallThick, depth: boxSize }, 'box', darkRed, [0, wallThick / 2, 0], [1, 1, 1], { metalness: 0.1, roughness: 0.6, receiveShadow: true })
    // Front wall (+Z)
    createPart(baseGroup, { width: boxSize, height: boxHeight, depth: wallThick }, 'box', red, [0, boxHeight / 2, wallOffset], [1, 1, 1], { metalness: 0.25, roughness: 0.35, castShadow: true, receiveShadow: true })
    // Back wall (-Z)
    createPart(baseGroup, { width: boxSize, height: boxHeight, depth: wallThick }, 'box', red, [0, boxHeight / 2, -wallOffset], [1, 1, 1], { metalness: 0.25, roughness: 0.35, castShadow: true, receiveShadow: true })
    // Left wall (-X)
    createPart(baseGroup, { width: wallThick, height: boxHeight, depth: boxSize }, 'box', red, [-wallOffset, boxHeight / 2, 0], [1, 1, 1], { metalness: 0.25, roughness: 0.35, castShadow: true, receiveShadow: true })
    // Right wall (+X)
    createPart(baseGroup, { width: wallThick, height: boxHeight, depth: boxSize }, 'box', red, [wallOffset, boxHeight / 2, 0], [1, 1, 1], { metalness: 0.25, roughness: 0.35, castShadow: true, receiveShadow: true })

    // Gold ribbons on the 4 outer walls
    createPart(baseGroup, { width: 0.22, height: boxHeight + 0.01, depth: boxSize + 0.03 }, 'box', gold, [0, boxHeight / 2, 0], [1, 1, 1], { metalness: 0.78, roughness: 0.2 })
    createPart(baseGroup, { width: boxSize + 0.03, height: boxHeight + 0.01, depth: 0.22 }, 'box', gold, [0, boxHeight / 2, 0], [1, 1, 1], { metalness: 0.78, roughness: 0.2 })

    // Golden interior light glow (appears inside the box as it opens)
    const innerGlow = createPart(
      baseGroup,
      { width: boxSize - wallThick * 2.1, height: 0.04, depth: boxSize - wallThick * 2.1 },
      'box',
      { r: 255, g: 225, b: 110 },
      [0, boxHeight - 0.1, 0],
      [1, 1, 1],
      { unlit: true, opacity: 0.0, forceTransparent: true }
    )
    const innerLight = world.createEntity()
    world.setParent(innerLight, baseGroup)
    ecs.Position.set(world, innerLight, { x: 0, y: boxHeight * 0.65, z: 0 })
    ecs.Light.set(world, innerLight, {
      type: 'point',
      r: 255,
      g: 215,
      b: 100,
      intensity: 0,
      distance: 6,
    })

    // 2. Lid Pivot at back-top edge so it hinges open backwards
    const lidPivot = world.createEntity()
    world.setParent(lidPivot, rootEid)
    ecs.Position.set(world, lidPivot, { x: 0, y: boxHeight, z: -half })

    createPart(
      lidPivot,
      { width: 1.54, height: 0.24, depth: 1.54 },
      'box',
      red,
      [0, 0.12, half],
      [1, 1, 1],
      { metalness: 0.25, roughness: 0.35, castShadow: true }
    )

    // Gold ribbons on lid
    createPart(lidPivot, { width: 1.57, height: 0.26, depth: 0.24 }, 'box', gold, [0, 0.12, half], [1, 1, 1], { metalness: 0.78, roughness: 0.2 })
    createPart(lidPivot, { width: 0.24, height: 0.26, depth: 1.57 }, 'box', gold, [0, 0.12, half], [1, 1, 1], { metalness: 0.78, roughness: 0.2 })

    // Giant Gold Bow on top of the lid
    const bowCenter = [0, 0.34, half] as [number, number, number]
    createPart(lidPivot, { radius: 0.13 }, 'sphere', gold, bowCenter, [1, 0.8, 1], { metalness: 0.82, roughness: 0.18 })
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4
      createPart(
        lidPivot,
        { radius: 0.22, tube: 0.065, radialSegments: 10, tubularSegments: 18 },
        'torus',
        gold,
        [Math.cos(angle) * 0.22, 0.38, half + Math.sin(angle) * 0.22],
        [1, 0.7, 1],
        { metalness: 0.82, roughness: 0.18 },
        [0, -angle, Math.PI / 6]
      )
    }

    // 3. Christmas Tree Group (starts tucked inside the box and rises straight out!)
    const treeGroup = world.createEntity()
    world.setParent(treeGroup, rootEid)
    ecs.Position.set(world, treeGroup, { x: 0, y: -0.25, z: 0 })
    ecs.Scale.set(world, treeGroup, { x: 0.42, y: 0.42, z: 0.42 })
    ecs.Hidden.set(world, treeGroup, {})

    // Trunk
    createPart(treeGroup, { radius: 0.16, height: 0.65 }, 'cylinder', trunkBrown, [0, 0.32, 0], [1, 1, 1], { roughness: 0.9, castShadow: true })

    // 3 Pine Tiers (Cones)
    const tiers = [
      { y: 1.05, radius: 0.95, height: 1.05, color: darkGreen },
      { y: 1.72, radius: 0.74, height: 0.92, color: midGreen },
      { y: 2.30, radius: 0.50, height: 0.76, color: lightGreen },
    ]
    tiers.forEach((tier) => {
      createPart(
        treeGroup,
        { radius: tier.radius, height: tier.height, radialSegments: 18 },
        'cone',
        tier.color,
        [0, tier.y, 0],
        [1, 1, 1],
        { roughness: 0.75, castShadow: true }
      )
    })

    // Glowing Decorations (Ornaments) arranged in spirals around each tier
    const ornamentColors = [
      { r: 255, g: 55, b: 65 },   // red
      { r: 255, g: 215, b: 40 },  // gold
      { r: 50, g: 180, b: 255 },  // blue
      { r: 255, g: 95, b: 210 },  // pink
      { r: 65, g: 255, b: 170 },  // mint
      { r: 255, g: 255, b: 255 }, // silver/white
    ]
    const ornaments: { eid: ecs.Eid; baseColor: { r: number; g: number; b: number }; phase: number }[] = []

    const addOrnamentsOnTier = (tierY: number, tierRadius: number, tierHeight: number, count: number, offsetAngle: number) => {
      const bottomY = tierY - tierHeight * 0.42
      for (let i = 0; i < count; i++) {
        const t = i / count
        const y = bottomY + t * tierHeight * 0.72
        const fracFromTop = Math.max(0.18, 1 - (y - (tierY - tierHeight / 2)) / tierHeight)
        const r = tierRadius * fracFromTop * 0.98
        const angle = offsetAngle + i * 2.2
        const color = ornamentColors[(i + Math.round(tierY * 10)) % ornamentColors.length]

        const ornEid = createPart(
          treeGroup,
          { radius: 0.068 },
          'sphere',
          color,
          [Math.cos(angle) * r, y, Math.sin(angle) * r],
          [1, 1, 1],
          { unlit: true }
        )
        ornaments.push({ eid: ornEid, baseColor: color, phase: i * 1.1 + tierY * 2.0 })
      }
    }

    addOrnamentsOnTier(1.05, 0.95, 1.05, 10, 0)
    addOrnamentsOnTier(1.72, 0.74, 0.92, 8, 0.8)
    addOrnamentsOnTier(2.30, 0.50, 0.76, 6, 1.5)

    // Glowing Star on top of the tree
    const starGroup = world.createEntity()
    world.setParent(starGroup, treeGroup)
    ecs.Position.set(world, starGroup, { x: 0, y: 2.86, z: 0 })

    const starColor = { r: 255, g: 230, b: 85 }
    createPart(starGroup, { radius: 0.24 }, 'tetrahedron', starColor, [0, 0, 0], [1, 1.15, 0.5], { unlit: true })
    createPart(starGroup, { radius: 0.24 }, 'tetrahedron', starColor, [0, 0, 0], [1, 1.15, 0.5], { unlit: true }, [Math.PI, Math.PI / 4, 0])

    // Soft glowing halo sphere around star
    const starHalo = world.createEntity()
    world.setParent(starHalo, starGroup)
    ecs.SphereGeometry.set(world, starHalo, { radius: 0.36 })
    ecs.UnlitMaterial.set(world, starHalo, {
      r: 255,
      g: 235,
      b: 120,
      opacity: 0.28,
      forceTransparent: true,
    })

    // Warm Point Light inside star to illuminate the tree & box
    const starLight = world.createEntity()
    world.setParent(starLight, starGroup)
    ecs.Light.set(world, starLight, {
      type: 'point',
      r: 255,
      g: 225,
      b: 130,
      intensity: 3.8,
      distance: 9,
    })

    // 4. Cylindrical Curved 3D "Merry Christmas!" Text Ring wrapping around the Christmas Tree
    const orbitTextGroup = world.createEntity()
    world.setParent(orbitTextGroup, rootEid)
    ecs.Position.set(world, orbitTextGroup, { x: 0, y: 1.8, z: 0 })
    ecs.Scale.set(world, orbitTextGroup, { x: 0.01, y: 0.01, z: 0.01 })
    ecs.Hidden.set(world, orbitTextGroup, {})

    const orbitRadius = 1.55
    const curvedPhrase = 'Merry Christmas!  '
    const charWeight = (ch: string) => {
      if (ch === ' ') return 1.1
      if ('MWm'.includes(ch)) return 1.35
      if ('ilrt!'.includes(ch)) return 0.7
      return 1.0
    }
    const weights = Array.from(curvedPhrase).map(charWeight)
    const totalWeight = weights.reduce((sum, w) => sum + w, 0)
    let cursor = 0
    for (let i = 0; i < curvedPhrase.length; i++) {
      const ch = curvedPhrase[i]
      const w = weights[i]
      const mid = cursor + w * 0.5
      cursor += w
      if (ch === ' ') continue

      // Advance left-to-right across the front (+Z) of the cylinder with proportional kerning
      const angle = (mid / totalWeight) * Math.PI * 2
      const x = Math.sin(angle) * orbitRadius
      const z = Math.cos(angle) * orbitRadius

      const holder = world.createEntity()
      world.setParent(holder, orbitTextGroup)
      ecs.Position.set(world, holder, { x, y: 0, z })
      const faceOutQ = ecs.math.quat.yRadians(angle)
      ecs.Quaternion.set(world, holder, { x: faceOutQ.x, y: faceOutQ.y, z: faceOutQ.z, w: faceOutQ.w })

      // 3D depth shadow layer behind letter (deep crimson)
      const shadowChar = world.createEntity()
      world.setParent(shadowChar, holder)
      ecs.Position.set(world, shadowChar, { x: 0.012, y: -0.012, z: -0.02 })
      ecs.Scale.set(world, shadowChar, { x: 0.72, y: 0.72, z: 0.72 })
      ecs.Ui.set(world, shadowChar, {
        type: '3d',
        text: ch,
        color: '#b00018',
        fontSize: 54,
        font: 'Roboto',
        width: '100',
        height: '100',
        textAlign: 'center',
        verticalTextAlign: 'center',
        backgroundOpacity: 0,
        ignoreRaycast: true,
      })

      // Front glowing golden letter
      const frontChar = world.createEntity()
      world.setParent(frontChar, holder)
      ecs.Position.set(world, frontChar, { x: 0, y: 0, z: 0.005 })
      ecs.Scale.set(world, frontChar, { x: 0.72, y: 0.72, z: 0.72 })
      ecs.Ui.set(world, frontChar, {
        type: '3d',
        text: ch,
        color: '#ffe066',
        fontSize: 54,
        font: 'Roboto',
        width: '100',
        height: '100',
        textAlign: 'center',
        verticalTextAlign: 'center',
        backgroundOpacity: 0,
        ignoreRaycast: true,
      })
    }

    // Store ALL mutable state in a plain JS object (never capture the reused ECS cursor in closures!)
    const state: GiftBoxState = {
      baseGroup,
      lidPivot,
      innerGlow,
      innerLight,
      treeGroup,
      orbitTextGroup,
      starGroup,
      starHalo,
      ornaments,
      openProgress: 0,
      elapsed: 0,
      isOpening: false,
      isOpen: false,
      bannerShown: false,
      triggerOpen: () => {},
      onPointerDown: () => {},
    }

    const triggerOpen = (e?: any) => {
      if (state.elapsed < 0.35) return
      if (state.isOpening || state.isOpen) return
      const hitTarget = e?.data?.target
      if (hitTarget && ecs.Ui.has(world, hitTarget)) return

      state.isOpening = true
      state.openProgress = 0
      state.bannerShown = false
    }

    const onPointerDown = (e: PointerEvent) => {
      if (state.elapsed < 0.35) return
      if (state.isOpening || state.isOpen) return
      // Ignore clicks on the bottom-right Reset button area
      if (e.clientX > window.innerWidth - 140 && e.clientY > window.innerHeight - 80) return
      triggerOpen()
    }

    state.triggerOpen = triggerOpen
    state.onPointerDown = onPointerDown
    giftBoxMap.set(rootEid, state)

    // Listen on BOTH 8th Wall ECS input and native DOM pointerdown for 100% reliability
    world.events.addListener(world.events.globalId, ecs.input.SCREEN_TOUCH_START, triggerOpen)
    window.addEventListener('pointerdown', onPointerDown)
  },
  tick: (world, component) => {
    const state = giftBoxMap.get(component.eid)
    if (!state) return

    const dt = Math.min(world.time.delta / 1000, 0.05)
    state.elapsed += dt
    const t = state.elapsed

    // Subtle idle anticipation bounce before the box is opened
    if (!state.isOpening && !state.isOpen) {
      const idleSquash = 1 + Math.sin(t * 2.4) * 0.015
      ecs.Scale.set(world, state.baseGroup, { x: idleSquash, y: 1 / idleSquash, z: idleSquash })
      return
    }

    if (state.isOpening && !state.isOpen) {
      // Total dramatic sequence duration ~ 2.8 seconds
      state.openProgress = Math.min(1, state.openProgress + dt / 2.8)
      const p = state.openProgress

      // Phase 1 (0.0 -> 0.22): Gift box rattles & squashes in anticipation
      if (p < 0.22) {
        const sp = p / 0.22
        const shake = Math.sin(sp * Math.PI * 10) * 0.06 * (1 - sp * 0.3)
        const baseQ = ecs.math.quat.pitchYawRollRadians(ecs.math.vec3.xyz(0, 0, shake))
        ecs.Quaternion.set(world, state.baseGroup, { x: baseQ.x, y: baseQ.y, z: baseQ.z, w: baseQ.w })
        const squash = 1 + Math.sin(sp * Math.PI) * 0.08
        ecs.Scale.set(world, state.baseGroup, { x: squash, y: 1 / squash, z: squash })
      } else {
        ecs.Quaternion.set(world, state.baseGroup, { x: 0, y: 0, z: 0, w: 1 })
        ecs.Scale.set(world, state.baseGroup, { x: 1, y: 1, z: 1 })
      }

      // Phase 2 (0.18 -> 0.56): Lid hinges open dramatically with springy overshoot
      const lidRaw = Math.max(0, Math.min(1, (p - 0.18) / 0.38))
      const lidBackOut = (() => {
        const c1 = 1.70158
        const c3 = c1 + 1
        return 1 + c3 * Math.pow(lidRaw - 1, 3) + c1 * Math.pow(lidRaw - 1, 2)
      })()
      const lidAngle = -lidBackOut * (114 * Math.PI / 180)
      const lidQ = ecs.math.quat.pitchYawRollRadians(ecs.math.vec3.xyz(lidAngle, 0, 0))
      ecs.Quaternion.set(world, state.lidPivot, { x: lidQ.x, y: lidQ.y, z: lidQ.z, w: lidQ.w })

      // Golden interior light glows brighter as the lid lifts
      const glowAlpha = Math.max(0, Math.min(0.65, (p - 0.18) / 0.30 * 0.65))
      ecs.UnlitMaterial.set(world, state.innerGlow, {
        r: 255,
        g: 225,
        b: 110,
        opacity: glowAlpha,
        forceTransparent: true,
      })
      ecs.Light.set(world, state.innerLight, {
        type: 'point',
        r: 255,
        g: 215,
        b: 100,
        intensity: glowAlpha * 8,
        distance: 6,
      })

      // Show 3D orbiting "Merry Christmas!" text & tree right as the lid opens
      if (!state.bannerShown && p >= 0.34) {
        state.bannerShown = true
        ecs.Hidden.remove(world, state.treeGroup)
        ecs.Hidden.remove(world, state.orbitTextGroup)
        world.events.dispatch(world.events.globalId, GIFT_OPENED_EVENT)
      }

      // Phase 3 (0.34 -> 1.0): Christmas tree rises straight out of the box & spins 360°
      if (p >= 0.34) {
        const treeRaw = Math.max(0, Math.min(1, (p - 0.34) / 0.66))
        const treeEase = 1 - Math.pow(1 - treeRaw, 3)
        const riseBounce = treeRaw < 1 ? Math.sin(treeRaw * Math.PI) * 0.05 : 0

        const treeY = -0.25 + treeEase * 1.21 + riseBounce
        const treeScale = 0.42 + treeEase * 0.58
        const treeSpin = (1 - Math.pow(1 - treeRaw, 2)) * Math.PI * 2

        ecs.Position.set(world, state.treeGroup, { x: 0, y: treeY, z: 0 })
        ecs.Scale.set(world, state.treeGroup, { x: treeScale, y: treeScale, z: treeScale })
        const treeQ = ecs.math.quat.yRadians(treeSpin)
        ecs.Quaternion.set(world, state.treeGroup, { x: treeQ.x, y: treeQ.y, z: treeQ.z, w: treeQ.w })

        const textScale = Math.max(0.01, treeEase)
        const textY = 1.6 + treeEase * 1.05
        ecs.Scale.set(world, state.orbitTextGroup, { x: textScale, y: textScale, z: textScale })
        ecs.Position.set(world, state.orbitTextGroup, { x: 0, y: textY, z: 0 })
      }

      if (p >= 1) {
        state.isOpening = false
        state.isOpen = true
        ecs.Position.set(world, state.treeGroup, { x: 0, y: 0.96, z: 0 })
        ecs.Scale.set(world, state.treeGroup, { x: 1, y: 1, z: 1 })
        ecs.Scale.set(world, state.orbitTextGroup, { x: 1, y: 1, z: 1 })
      }
    }

    if (state.isOpening || state.isOpen) {
      // Continuously spin the 3D "Merry Christmas!" text around the Christmas tree
      const orbitQ = ecs.math.quat.yRadians(t * 0.75)
      ecs.Quaternion.set(world, state.orbitTextGroup, { x: orbitQ.x, y: orbitQ.y, z: orbitQ.z, w: orbitQ.w })

      if (state.isOpen) {
        ecs.Position.set(world, state.orbitTextGroup, { x: 0, y: 2.65 + Math.sin(t * 1.8) * 0.12, z: 0 })
        const gentleSpin = ecs.math.quat.yRadians(t * 0.35)
        ecs.Quaternion.set(world, state.treeGroup, { x: gentleSpin.x, y: gentleSpin.y, z: gentleSpin.z, w: gentleSpin.w })
      }

      // Spin the glowing star gently and pulse its halo
      const starQ = ecs.math.quat.yRadians(t * 1.4)
      ecs.Quaternion.set(world, state.starGroup, { x: starQ.x, y: starQ.y, z: starQ.z, w: starQ.w })
      const haloScale = 0.9 + 0.22 * Math.sin(t * 3.8)
      ecs.Scale.set(world, state.starHalo, { x: haloScale, y: haloScale, z: haloScale })

      // Twinkle the glowing ornaments
      for (const orn of state.ornaments) {
        const pulse = 0.62 + 0.38 * Math.sin(t * 3.5 + orn.phase)
        ecs.UnlitMaterial.set(world, orn.eid, {
          r: Math.min(255, Math.round(orn.baseColor.r * pulse)),
          g: Math.min(255, Math.round(orn.baseColor.g * pulse)),
          b: Math.min(255, Math.round(orn.baseColor.b * pulse)),
        })
      }
    }
  },
  remove: (world, component) => {
    const state = giftBoxMap.get(component.eid)
    if (state) {
      world.events.removeListener(world.events.globalId, ecs.input.SCREEN_TOUCH_START, state.triggerOpen)
      window.removeEventListener('pointerdown', state.onPointerDown)
      giftBoxMap.delete(component.eid)
    }
  },
})

export {
  GiftBox,
  GIFT_OPENED_EVENT,
}
