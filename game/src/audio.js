// All match sounds are synthesized locally; there are no audio assets.
export function createAudio() {
  let ac=null, muted=false;
  function init(){if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();}
  function tone(freq,duration,volume=.08,type='sine',delay=0){
    if(!ac||muted)return;const osc=ac.createOscillator(),gain=ac.createGain(),at=ac.currentTime+delay;
    osc.type=type;osc.frequency.setValueAtTime(freq,at);gain.gain.setValueAtTime(volume,at);gain.gain.exponentialRampToValueAtTime(.0001,at+duration);
    osc.connect(gain).connect(ac.destination);osc.start(at);osc.stop(at+duration);
  }
  function cheer(){
    if(!ac||muted)return;
    const length=ac.sampleRate*1.7,buffer=ac.createBuffer(1,length,ac.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++)data[i]=(Math.random()*2-1)*Math.sin(Math.PI*i/length);
    const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain();noise.buffer=buffer;filter.type='bandpass';filter.frequency.value=850;filter.Q.value=.65;gain.gain.value=.32;
    noise.connect(filter).connect(gain).connect(ac.destination);noise.start();
    [220,277,330,440].forEach((f,i)=>tone(f,.7,.035,'triangle',i*.11));
  }
  return {init,toggle(){muted=!muted;return muted;},play(event){
    if(event==='goal')cheer();
    else if(event==='whistle'){tone(1850,.17,.065);tone(2130,.4,.045,'sine',.21);}
    else if(event==='shot'){tone(95,.13,.17,'triangle');tone(160,.06,.045);}
    else if(event==='pass')tone(170,.075,.07,'triangle');
    else if(event==='receive')tone(240,.05,.035,'triangle');
    else if(event==='save'||event==='tackle')tone(80,.13,.09,'triangle');
  }};
}
