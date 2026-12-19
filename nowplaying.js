const LASTFM_USER = 'archercat8'
const LASTFM_KEY = '54769c1b563bffb69d53cdb185bea09b'
const LASTFM_URL = `https://ws.audioscrobbler.com/2.0/?method=user.getrecenttracks&limit=1&format=json&user=${LASTFM_USER}&api_key=${LASTFM_KEY}`

const npBox = document.getElementById('nowplaying')
const npArt = document.getElementById('np-art')
const npStatus = document.getElementById('np-status')
const npTrack = document.getElementById('np-track')
const npArtist = document.getElementById('np-artist')

function timeAgo(uts) {
  const secs = Math.max(0, Math.floor(Date.now() / 1000) - uts)
  if (secs < 3600) return Math.max(1, Math.round(secs / 60)) + ' min ago'
  if (secs < 86400) return Math.round(secs / 3600) + ' hr ago'
  return Math.round(secs / 86400) + ' days ago'
}

function showSong(song) {
  const live = song['@attr']?.nowplaying === 'true'
  if (live) npStatus.textContent = 'Now playing'
  else npStatus.textContent = 'Last played' + (song.date ? ' · ' + timeAgo(song.date.uts) : '')

  npBox.classList.toggle('live', live)
  npBox.classList.remove('offline')

  npTrack.textContent = song.name
  npTrack.href = song.url
  npTrack.hidden = false
  npArtist.textContent = song.artist['#text'] || song.artist.name || ''

  const pics = song.image || []
  const pic = (pics.at(-2) || pics.at(-1))?.['#text']
  npArt.hidden = !pic
  if (pic) npArt.src = pic
}

function showOffline() {
  npStatus.textContent = 'Offline'
  npBox.classList.remove('live')
  npBox.classList.add('offline')
  npTrack.hidden = true
  npArt.hidden = true
  npArtist.textContent = "The server isn't responding right now. Sorry fam!"
}

async function checkSong() {
  try {
    const res = await fetch(LASTFM_URL)
    const data = await res.json()
    showSong(data.recenttracks.track[0])
  } catch (e) {
    showOffline()
  }
}

npBox.hidden = false
checkSong()
setInterval(() => { if (!document.hidden) checkSong() }, 30000)
