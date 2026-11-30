type Pen = CanvasRenderingContext2D
const turn = 2 * Math.PI

export function lace(ctx: Pen) {
  ctx.lineWidth = 1.25
  for (const radius of [14, 22, 35, 52, 62, 68, 74]) {
    ctx.beginPath()
    ctx.arc(0, 0, radius, 0, turn)
    ctx.stroke()
  }
  for (let i = 0; i < 20; i++) {
    ctx.save()
    ctx.rotate(i * turn / 20)
    ctx.beginPath()
    ctx.ellipse(41, 0, 21, 7, 0, 0, turn)
    ctx.ellipse(73, 0, 7, 6, 0, 0, turn)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(4, 0)
    ctx.lineTo(67, 0)
    ctx.stroke()
    ctx.restore()
  }
}

export function glass(ctx: Pen) {
  ctx.beginPath()
  ctx.roundRect(-75, -83, 150, 166, 17)
  ctx.fill()
  ctx.lineWidth = 1.4
  ctx.globalCompositeOperation = 'destination-out'
  ctx.beginPath()
  ctx.roundRect(-68, -76, 136, 152, 13)
  ctx.stroke()
  for (let i = 0; i < 820; i++) {
    const x = (i * 59 % 131) - 65
    const y = (i * 127 % 149) - 74
    ctx.globalAlpha = 0.14 + (i % 11) * 0.037
    ctx.fillRect(x, y, 0.85, 0.85)
  }
}

export function gauze(ctx: Pen) {
  for (let x = -89; x <= 89; x += 4) {
    ctx.fillRect(x, -60, 1.05, 120)
  }
  ctx.globalAlpha = 0.78
  for (let y = -59; y <= 59; y += 4) {
    ctx.fillRect(-90, y, 180, 1.15)
  }
}
