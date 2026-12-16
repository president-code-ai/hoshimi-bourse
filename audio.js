"use strict";

const Sound = (() => {
  const rate = 32000;
  const hz = midi => 440 * 2 ** ((midi-69)/12);
  const clips = new Map(), playing = new Set();
  let context, master, enabled = false, unavailable = false, volume = 65, request = 0;
  let welcome = false;
  const tracks = ["picnic","cafe","walk","park","stars"];
  const accents = new Set(["complete","card","combo","invest"]);
  const samples = new Map();
  let music, track = "picnic", musicVolume = 32;

  function media(name, loop) {
    if (typeof GameScore === "undefined") throw new Error("Audio data pending");
    const player = new Audio();
    player.loop = loop;
    let gain;
    // Local file URLs can become silent when routed through a cross-origin media node.
    if (location.protocol !== "file:" && context.createMediaElementSource) {
      gain = context.createGain();
      gain.gain.value = 0;
      gain.connect(loop ? context.destination : master);
      context.createMediaElementSource(player).connect(gain);
    }
    const data = atob(GameScore[name]);
    const bytes = new Uint8Array(data.length);
    for (let i=0;i<data.length;i++) bytes[data.length-1-i] = data.charCodeAt(i);
    player.src = URL.createObjectURL(new Blob([bytes],{type:"audio/mpeg"}));
    return {player, gain, name};
  }

  function levelOf(clip, value) {
    if (clip.gain) clip.gain.gain.setTargetAtTime(value,context.currentTime,.025);
    else clip.player.volume = value;
  }

  // A 16-bar city theme. The second skyline adds a faster, higher countermelody.
  let skyline;
  function cityTheme(stage) {
    const beat = 60/[0,114,132,136,140][stage], rate = 22050;
    const buffer = context.createBuffer(1,Math.round(64*beat*rate),rate);
    const out = buffer.getChannelData(0);
    function note(at, midi, beats, level) {
      const start = Math.round(at*beat*rate), length = Math.round(beats*beat*rate);
      const step = 2*Math.PI*hz(midi)/rate;
      for (let i=0;i<length;i++) {
        const a = i*step, env = Math.min(1,i/120)*(1-i/length)**2;
        out[(start+i)%out.length] += level*env*(Math.sin(a)+.24*Math.sin(2*a));
      }
    }
    const chords = [[48,64,67,71],[45,60,64,67],[41,60,64,69],[43,59,62,69],
                    [40,59,62,67],[45,60,64,71],[38,60,65,69],[43,59,65,69]];
    for (let bar=0;bar<16;bar++) {
      const c = chords[bar%8], t = 4*bar;
      for (const offset of [0,1.5,2.5]) note(t+offset,c[0]+(offset===1.5?7:0),1.25,.38);
      for (const offset of [.5,2,3.5]) for (const n of c.slice(1)) note(t+offset,n,.68,.10);
      const melody = bar%2 ? [3,2,1,2] : [1,2,3,2];
      melody.forEach((v,i)=>note(t+[0,.75,1.5,3][i],c[v]+(bar>=8?12:0),1.2,.19));
      if (stage>=2) for (let i=0;i<4;i++) note(t+i+.5,c[1+i%3]+12,.42,.085);
      if (stage>=3) for (const off of [.75,2.75]) note(t+off,c[0]+12,.44,.13);
      if (stage===4 && bar%2) [1,2,3].forEach((v,i)=>note(t+3+i*.25,c[v]+12,.5,.11));
    }
    return buffer;
  }

  function syncMusic() {
    try {
      const city = typeof track === "number";
      const playingMusic = enabled && musicVolume && !document.hidden;
      if (skyline && (!playingMusic || skyline.name!==track)) {
        skyline.source.stop();
        skyline.gain.disconnect();
        skyline = null;
      }
      if (music && music.name !== track) {
        music.player.pause();
        URL.revokeObjectURL(music.player.src);
        music.player.removeAttribute("src");
        music.player.load();
        music.gain?.disconnect();
        music = null;
      }
      if (!track || !playingMusic) {
        music?.player.pause();
        return;
      }
      if (city) {
        if (!skyline) {
          const source = context.createBufferSource(), gain = context.createGain();
          source.buffer = cityTheme(track);
          source.loop = true;
          gain.gain.value = 0;
          source.connect(gain);
          gain.connect(context.destination);
          source.start();
          skyline = {source,gain,name:track};
        }
        levelOf(skyline,.55*musicVolume/100);
        return;
      }
      music ??= media(track,true);
      levelOf(music,.55*musicVolume/100);
      if (music.player.paused) music.player.play()?.catch(()=>{});
    } catch { /* Music is optional on devices without media playback. */ }
  }

  function setStage(id, renewal=0) {
    track = id === null ? null : renewal || tracks[id % tracks.length];
    syncMusic();
  }

  function setMusicVolume(percent) {
    if (!Number.isInteger(percent) || percent<0 || percent>100) return;
    musicVolume = percent;
    syncMusic();
  }

  function accent(name, level) {
    if (!accents.has(name)) return;
    try {
      if (!samples.has(name)) samples.set(name,media(name,false));
      const clip = samples.get(name);
      for (const other of samples.values()) other.player.pause();
      clip.player.currentTime = 0;
      levelOf(clip,.36*level*(clip.gain ? 1 : (volume/100)**1.35));
      clip.player.play()?.catch(()=>{});
    } catch { /* The synthesized cue still plays. */ }
  }

  // Each cue is rendered once, including its percussion and short stereo reflections.
  function render(name) {
    const score = [];
    function tone(at, frequency, duration, gain, pan = 0, bend = 0, attack = .003) {
      score.push({at, frequency, duration, gain, pan, bend, attack});
    }
    function noise(at, duration, gain, pan = 0, attack = .002) {
      tone(at, 0, duration, gain, pan, 0, attack);
    }
    function wood(at, note, gain, pan = 0) {
      const f = hz(note);
      tone(at, f, .22, gain, pan, .04);
      tone(at, f*3.94, .074, gain*.37, pan);
      tone(at, f*6.12, .048, gain*.14, pan);
      noise(at, .04, gain*.48, pan);
    }
    function bell(at, note, gain, pan = 0, length = .63) {
      const f = hz(note);
      tone(at, f, length, gain, pan);
      tone(at+.004, f*1.005, length*.86, gain*.22, -pan);
      tone(at, f*2.01, length*.57, gain*.39, pan);
      tone(at, f*3.98, length*.29, gain*.19, -pan);
    }
    function coin(at, gain, pan) {
      noise(at, .038, gain*.72, pan);
      tone(at, 1758, .24, gain*.66, pan);
      tone(at, 2670, .17, gain*.35, -pan);
      tone(at+.031, 3521, .15, gain*.22, pan);
    }
    function horn(at, note, length, gain, pan) {
      const f = hz(note);
      tone(at, f, length, gain, pan, -.056, .028);
      tone(at, f*2, length*.92, gain*.44, pan, -.06, .024);
      tone(at, f*3, length*.76, gain*.17, -pan, -.065, .018);
      tone(at+.012, f*.996, length, gain*.35, -pan, -.04, .039);
    }
    function chime(notes, spacing, gain, start = 0) {
      notes.forEach((n,i)=>bell(start+i*spacing,n,gain,i%2 ? .28 : -.28));
    }
    function clack(at, f, gain, pan) {
      noise(at, .029, gain*.86, pan, .0007);
      tone(at, f, .084, gain, pan, .36, .001);
      tone(at, f*2.82, .052, gain*.47, pan, .08, .001);
      tone(at, 127, .102, gain*.42, 0, .22);
    }
    switch (name) {
      case "home":
        wood(0,50,.32); chime([66,69,74],.072,.20);
        break;
      case "rival":
        wood(0,57,.20,-.15); wood(.078,62,.19,.15);
        break;
      case "roll":
        [.0,.061,.109,.183,.262,.355,.461].forEach((t,i)=>{
          clack(t,[450,702,540,636,470,590,392][i],.29-i*.018,(i-3)*.16);
        });
        break;
      case "face":
        clack(0,330,.3,0); bell(.018,74,.23,-.16,.35); bell(.09,81,.14,.22,.39);
        break;
      case "step":
        tone(0,235,.093,.20,0,.84);
        tone(.004,560,.048,.093,.1,.14); noise(0,.045,.10);
        break;
      case "ticket":
        tone(0,810,.16,.16,0,-.52); bell(.056,81,.1,.2,.21);
        break;
      case "seal":
        chime([74,81,86],.067,.21); wood(0,62,.22);
        break;
      case "complete":
        chime([69,74,78,81,86],.072,.18); horn(.18,62,.66,.24,-.12);
        break;
      case "bank":
        bell(0,62,.29,-.2); bell(.136,69,.24,.2);
        break;
      case "payday":
        clack(0,360,.3,0); bell(.044,78,.21,-.2);
        [0,.083,.144,.20,.238].forEach((t,i)=>coin(.12+t,.16,(i-2)*.27));
        chime([62,66,69,74],.086,.2,.22);
        break;
      case "festival":
        [62,66,69,78].forEach((n,i)=>wood(i*.068,n,.28,i*.2-.3));
        bell(.222,81,.15);
        break;
      case "buy":
        wood(0,62,.25,-.22); wood(.077,69,.22,.15); bell(.15,78,.18,.32,.41);
        break;
      case "sell":
        wood(0,74,.24,.19); wood(.079,69,.23,-.12); coin(.15,.21,-.28);
        break;
      case "shop":
        clack(0,305,.3,-.1); coin(.065,.19,.24);
        bell(.135,74,.25,-.20,.76); bell(.24,78,.2,.24,.76);
        break;
      case "invest":
        clack(0,292,.32,-.31); clack(.112,408,.32,.2);
        wood(.16,50,.27); chime([62,69,74,78],.073,.18,.19);
        break;
      case "pay":
        coin(0,.2,.3); coin(.074,.13,-.22);
        wood(.065,61,.28); wood(.185,54,.32,-.1);
        tone(.183,110,.29,.21,0,.45);
        break;
      case "receive":
        coin(0,.22,-.3); coin(.081,.18,.25); chime([69,78],.10,.2,.116);
        break;
      case "shuffle":
        noise(0,.13,.24,-.44,.025); noise(.065,.115,.21,.41,.023);
        wood(.132,62,.17);
        break;
      case "card":
      case "combo":
      case "block":
        noise(0,.29,.31,-.52,.09); noise(.077,.26,.28,.53,.088);
        clack(.241,427,.21,.15); bell(.268,69,.17,-.25);
        if (name === "card") chime([74,78,81],.072,.19,.30);
        if (name === "block") {
          wood(.34,67,.28,-.2); wood(.414,62,.29,.2); bell(.476,74,.18);
        }
        if (name === "combo") {
          chime([74,78,81,86,90],.071,.19,.3);
          horn(.49,62,.7,.27,-.2); horn(.582,69,.6,.18,.2);
        }
        break;
      case "win":
        [50,57,62,66].forEach((n,i)=>horn(i*.104,n,.52,.25,i*.2-.3));
        [69,71,73,74].forEach((n,i)=>bell(.4+i*.105,n,.19,i%2 ? .34 : -.34));
        [50,57,66,74].forEach((n,i)=>horn(.76+i*.009,n,1.24,.205,i*.25-.4));
        chime([78,81,86],.092,.16,.81);
        noise(.717,.71,.115,.15,.036); tone(.76,89,.47,.26,0,.63);
        break;
      case "finish":
        horn(0,62,.74,.26,-.23); horn(.165,57,.78,.25,.19);
        bell(.36,66,.18,.22,.92); bell(.56,62,.17,-.15,1);
        break;
      default: return null;
    }

    const duration = Math.max(...score.map(n=>n.at+n.duration))+.17;
    const buffer = context.createBuffer(2, Math.ceil(duration*rate), rate);
    const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
    // Audio variation must never consume the random sequence used by dice or cards.
    let seed = 7291;
    for (const part of score) {
      const start = Math.round(part.at*rate), count = Math.round(part.duration*rate);
      const attack = Math.max(1,Math.round(part.attack*rate));
      const decay = Math.exp(-5/(count-attack)), glide = Math.exp(-1/(.013*rate));
      const l = part.gain*Math.sqrt((1-part.pan)*.5), r = part.gain*Math.sqrt((1+part.pan)*.5);
      const increment = 2*Math.PI*part.frequency/rate;
      let phase = 0, sweep = part.bend, envelope = 1, low = 0, high = 0;
      for (let i=0;i<count;i++) {
        let wave;
        if (part.frequency) {
          wave = Math.sin(phase);
          phase += increment*(1+sweep);
          sweep *= glide;
        } else {
          seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
          const sample = seed/2147483648-1;
          low += .12*(sample-low);
          high += .76*(sample-high);
          wave = high-low;
        }
        if (i>attack) envelope *= decay;
        const v = wave*envelope*Math.min(1,i/attack,(count-i)/96);
        left[i+start] += v*l;
        right[i+start] += v*r;
      }
    }
    for (let i=0;i<left.length;i++) {
      const fade = Math.min(1,(left.length-i)/384);
      left[i] = fade*Math.tanh(left[i]+(i>=1184 ? .16*right[i-1184] : 0));
      right[i] = fade*Math.tanh(right[i]+(i>=1632 ? .14*left[i-1632] : 0));
    }
    return buffer;
  }

  function release(voice) {
    playing.delete(voice);
    voice.source.onended = null;
    voice.source.disconnect();
    voice.gain.disconnect();
  }

  function fade(voice) {
    if (voice.fading) return;
    voice.fading = true;
    const now = context.currentTime;
    voice.gain.gain.setValueAtTime(voice.gain.gain.value,now);
    voice.gain.gain.linearRampToValueAtTime(0,now+.009);
    voice.source.stop(now+.01);
  }

  function stop() {
    welcome = false;
    for (const clip of samples.values()) clip.player.pause();
    for (const voice of playing) fade(voice);
  }

  function play(name, pitch = 1, level = 1) {
    if (!enabled || !volume || document.hidden || context?.state !== "running") return;
    let voice;
    try {
      if (name==="face") for (const v of playing) if (v.name==="roll") fade(v);
      if (name==="win" || name==="finish") stop();
      accent(name,level);
      const buffer = clips.get(name) ?? render(name);
      if (!buffer) return;
      clips.set(name,buffer);
      while (playing.size>=6) {
        const oldest = playing.values().next().value;
        oldest.source.stop();
        release(oldest);
      }
      const source = context.createBufferSource(), gain = context.createGain();
      voice = {name,source,gain};
      source.buffer = buffer;
      source.playbackRate.value = pitch;
      gain.gain.value = level;
      source.connect(gain);
      gain.connect(master);
      source.onended = ()=>release(voice);
      source.start();
      playing.add(voice);
    } catch {
      // A sound device failure must not interrupt the match.
      if (voice) release(voice);
      enabled = false;
      syncMusic();
      stop();
      Sound.onError?.();
    }
  }

  function setVolume(percent) {
    if (!Number.isInteger(percent) || percent<0 || percent>100) return;
    volume = percent;
    if (!volume) stop();
    for (const clip of samples.values()) {
      if (!clip.gain) clip.player.volume = .36*(volume/100)**1.35;
    }
    if (master) master.gain.setTargetAtTime((volume/100)**1.35,context.currentTime,.012);
  }

  async function setEnabled(on) {
    if (unavailable) return;
    const token = ++request;
    enabled = welcome = on;
    if (!on) { stop(); syncMusic(); return; }
    try {
      if (!context) {
        context = new AudioContext();
        const limiter = context.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.knee.value = 6;
        limiter.ratio.value = 8;
        limiter.attack.value = .003;
        limiter.release.value = .16;
        const output = context.createGain();
        output.gain.value = (volume/100)**1.35;
        output.connect(limiter);
        limiter.connect(context.destination);
        master = output;
      }
      syncMusic();
      if (context.state !== "running") await context.resume();
      if (token !== request) return;
      enabled = context.state === "running";
      if (!enabled) syncMusic();
      if (enabled && welcome) play("home");
    } catch {
      if (token === request) {
        enabled = false;
        syncMusic();
        unavailable = !master;
      }
    }
  }

  function preview(name) {
    stop();
    play(name);
  }
  return { play, stop, preview, setVolume, setEnabled, setStage, syncMusic, setMusicVolume,
    get musicVolume(){return musicVolume;},
    get volume(){return volume;}, get enabled(){return enabled;}, get unavailable(){return unavailable;} };
})();
