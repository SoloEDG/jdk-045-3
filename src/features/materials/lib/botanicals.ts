type Pen = CanvasRenderingContext2D

function stroke(ctx: Pen, width: number, draw: () => void) {
  ctx.beginPath()
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  draw()
  ctx.stroke()
}

export function fern(ctx: Pen) {
  stroke(ctx, 3.1, () => {
    ctx.moveTo(-26, 130)
    ctx.bezierCurveTo(5, 32, -6, -60, 23, -132)
  })
  for (let i = 0; i < 15; i++) {
    const t = i / 15
    const y = 91 - 210 * t
    const x = -16 + 38 * t
    const span = 72 * Math.sin(Math.PI * (0.24 + 0.75 * t))
    for (const sign of [-1, 1]) {
      const yy = y + (sign > 0 ? -2 : 4)
      const dx = span * sign
      ctx.beginPath()
      ctx.moveTo(x, yy)
      ctx.bezierCurveTo(x + dx * 0.36, yy - 23, x + dx * 0.76, yy - 20, x + dx, yy - 26 - 13 * t)
      ctx.bezierCurveTo(x + dx * 0.74, yy - 3, x + dx * 0.3, yy - 5, x, yy + 4)
      ctx.fill()
      ctx.save()
      ctx.globalCompositeOperation = 'destination-out'
      stroke(ctx, 0.55, () => {
        ctx.moveTo(x + dx * 0.09, yy)
        ctx.quadraticCurveTo(x + dx * 0.58, yy - 13, x + dx * 0.95, yy - 26 - 11 * t)
      })
      ctx.restore()
    }
  }
}

export function ginkgo(ctx: Pen) {
  stroke(ctx, 2.5, () => {
    ctx.moveTo(0, 12)
    ctx.quadraticCurveTo(-2, 39, -38, 66)
  })
  ctx.beginPath()
  ctx.moveTo(0, 14)
  ctx.bezierCurveTo(-32, 7, -52, -7, -58, -25)
  ctx.bezierCurveTo(-52, -49, -28, -66, -4, -57)
  ctx.lineTo(1, -49)
  ctx.bezierCurveTo(21, -65, 47, -50, 61, -27)
  ctx.bezierCurveTo(55, -9, 28, 7, 0, 14)
  ctx.fill()
  ctx.save()
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = -5; i <= 5; i++) {
    stroke(ctx, 0.65, () => {
      ctx.moveTo(0, 11)
      ctx.quadraticCurveTo(i * 4, -16, i * 10, -53 + Math.abs(i) * 4)
    })
  }
  ctx.restore()
}

export function sprig(ctx: Pen) {
  stroke(ctx, 2.6, () => {
    ctx.moveTo(-23, 100)
    ctx.quadraticCurveTo(17, 25, 6, -41)
  })
  for (const [x, y] of [[-38, -39], [-18, -67], [8, -86], [33, -66], [42, -23], [-33, 2], [29, 14]]) {
    stroke(ctx, 1.5, () => {
      ctx.moveTo(2, y + 47)
      ctx.quadraticCurveTo(x * 0.2, y + 23, x, y)
    })
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 0.4
      ctx.beginPath()
      ctx.ellipse(x + Math.cos(angle) * 5, y + Math.sin(angle) * 5, 4.4, 3.3, angle, 0, Math.PI * 2)
      ctx.fill()
    }
  }
}
