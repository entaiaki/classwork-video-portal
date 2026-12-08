(() => {
  const canvas = document.getElementById("silk-light");
  const context = canvas.getContext("2d");
  if (!context) return;

  function draw() {
    const {width, height} = canvas.getBoundingClientRect();
    const density = Math.min(devicePixelRatio || 1, 1.5);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    context.scale(density, density);
    // A twisted strip of silk. Each curve follows a different distance from its centre.
    function point(t, across) {
      const angle = t * Math.PI * 2.15 - .4;
      const bend = Math.sin(t * 6.2 + .12);
      return [
        width * (-.18 + 1.4*t + .055*Math.sin(6.4*t) + .045*across*Math.sin(angle)),
        height * (.88 - .46*t + .13*bend + .115*across*Math.cos(angle) - .025*across*across)
      ];
    }
    function trace(across, backward) {
      const steps = 86;
      for (let i=0; i<=steps; i++) {
        const t = backward ? 1-i/steps : i/steps;
        const [x,y] = point(t,across);
        if (i === 0 && !backward) context.moveTo(x,y);
        else context.lineTo(x,y);
      }
    }
    const pigment = context.createLinearGradient(0,height,width*.95,0);
    pigment.addColorStop(0,"#ac656a");
    pigment.addColorStop(.31,"#e7ae6f");
    pigment.addColorStop(.53,"#9e788f");
    pigment.addColorStop(.75,"#dec6ad");
    pigment.addColorStop(1,"#fffbd7");
    context.fillStyle = pigment;
    context.beginPath(); trace(-1,false); trace(1,true); context.closePath();
    context.globalAlpha=.26; context.fill();
    const layers = 38;
    for (let band=0; band<layers; band++) {
      const v = -1 + 2*band/layers;
      const gloss = Math.exp(-Math.pow((v-.66)*5.8,2));
      context.fillStyle = v<0 ? "#82596e" : "#fffde5";
      context.globalAlpha = v<0 ? .10*(v*v) : .12+.49*gloss;
      context.beginPath(); trace(v,false); trace(v+2.08/layers,true); context.closePath(); context.fill();
    }
    context.globalAlpha=1;
  }
  const observer = new ResizeObserver(draw);
  observer.observe(canvas);
})();
