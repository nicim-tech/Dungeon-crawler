const Music = Audio("")
Music.loop = true
Music.volume = 0.5
Music.play ()

const MuteBtn = Document.getElementById("mute-btn")

MuteBtn.AddEventListener("Click", () =>{
    MusicMuted = !MusicMuted;

    if (MusicMuted) {
        MuteBtn.textContent = "🔇";
    } else {
        MuteBtn.textContent = "🔊";
    }
});