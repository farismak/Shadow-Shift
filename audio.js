// Web Audio rendering of Grieg, Peer Gynt Suite 1, IV (1888).
// The opening B-minor phrase, repeated with octave doubling and accelerando.
const soundtrack = (() => {
  const phrase = [
    47,49,50,52,54,50,54,null,53,49,53,null,52,48,52,null,
    47,49,50,52,54,50,54,59,57,54,50,54,57,null,null,null
  ];
  let context, bus, timer, next, cursor=0;
  let music=true, effects=true;
  try {
    music=localStorage.getItem('nova-music')!=='0';
    effects=localStorage.getItem('nova-mute')!=='1';
  } catch {}
  function wake(){
    if(!window.AudioContext)return;
    context??=new AudioContext();
    if(context.state==='suspended')context.resume().catch(()=>{});
  }
  function schedule(){
    const beat=30/(104+Math.min(tick/rate,60)*1.25);
    if(next<context.currentTime)next=context.currentTime;
    while(next<context.currentTime+.09){
      const note=phrase[cursor++ % phrase.length];
      if(note!==null){
        for(const octave of [0,12]){
          const source=context.createOscillator(), volume=context.createGain();
          source.type=octave?'sine':'triangle';
          source.frequency.value=440*2**((note+octave-69)/12);
          volume.gain.setValueAtTime(0,next);
          volume.gain.linearRampToValueAtTime(octave?.054:.105,next+.01);
          volume.gain.exponentialRampToValueAtTime(.0001,next+beat*1.5);
          source.connect(volume).connect(bus);
          source.start(next);source.stop(next+beat*1.6);
        }
      }
      next+=beat;
    }
  }
  function stop(){
    clearInterval(timer);
    if(bus){bus.disconnect();bus=null}
  }
  function play(){
    wake();
    if(!context||!music||bus||state!=='playing')return;
    bus=context.createGain();bus.connect(context.destination);
    next=context.currentTime+.02;
    schedule();timer=setInterval(schedule,50);
  }
  function effect(kind){
    if(!effects||!context)return;
    // Non-tonal filtered noise: sparks, a shattering shield and impact.
    const [duration,frequency,end,level]=({
      gem:[.095,7600,2400,.48],hit:[.37,780,75,1.1],
      shield:[.27,560,5200,.65],dash:[.16,3900,380,.6],
      near:[.22,450,2900,.38],spawn:[.14,360,120,.47]
    })[kind];
    const at=context.currentTime;
    const buffer=context.createBuffer(1,Math.ceil(context.sampleRate*duration),context.sampleRate);
    const data=buffer.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*level*(1-i/data.length)**2;
    const src=context.createBufferSource(),filter=context.createBiquadFilter();
    filter.type='bandpass';filter.frequency.setValueAtTime(frequency,at);
    filter.frequency.exponentialRampToValueAtTime(end,at+duration);
    src.buffer=buffer;src.connect(filter).connect(context.destination);src.start();
  }
  function sync(){
    for(const [id,on,label] of [['music',music,'music'],['audio',effects,'effects']]){
      $(id).classList.toggle('muted',!on);
      $(id).setAttribute('aria-pressed',String(on));
      $(id).ariaLabel=(on?'Mute ':'Enable ')+label;
    }
  }
  $('music').onclick=()=>{
    music=!music;sync();
    try{localStorage.setItem('nova-music',music?'1':'0')}catch{}
    if(music)play();else stop();
  };
  $('audio').onclick=()=>{
    effects=!effects;sync();
    try{localStorage.setItem('nova-mute',effects?'0':'1')}catch{}
    wake();effect('gem');
  };
  sync();
  return {play,stop,effect,reset(){stop();cursor=0}};
})();
