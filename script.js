// --- CONFIGURATION ---
const PIPED_API = "https://pipedapi.kavin.rocks";

// Elements
const playIcon = document.getElementById('play-icon');
const progressBar = document.getElementById('progress');
const titleDisplay = document.getElementById('track-title');
const artistDisplay = document.getElementById('track-artist');

// Variables
var player;
var isPlaying = false;
let library = JSON.parse(localStorage.getItem('streamFlowLib')) || [];
var progressTimer;

// 1. Initialize YouTube Player (Visible Background)
var tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
var firstScriptTag = document.getElementsByTagName('script')[0];
firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

function onYouTubeIframeAPIReady() {
    player = new YT.Player('player', {
        height: '100%', width: '100%', // Full size now
        videoId: '', // Initial video (optional)
        playerVars: { 
            'autoplay': 0, 
            'controls': 0, 
            'showinfo': 0, 
            'rel': 0,
            'iv_load_policy': 3,
            'fs': 0,
            'disablekb': 1
        },
        events: { 'onStateChange': onPlayerStateChange }
    });
}

function onPlayerStateChange(event) {
    if (event.data == YT.PlayerState.PLAYING) {
        isPlaying = true;
        playIcon.classList.replace('fa-play', 'fa-pause');
        startTimer();
    } 
    else if (event.data == YT.PlayerState.PAUSED) {
        isPlaying = false;
        playIcon.classList.replace('fa-pause', 'fa-play');
        stopTimer();
    }
    else if (event.data == YT.PlayerState.ENDED) {
        // --- LOOP LOGIC ---
        // Gaana khatam hote hi wapis play karo
        player.playVideo(); 
    }
}

// 2. Search Function
async function searchMusic() {
    const input = document.getElementById('search-input');
    const container = document.getElementById('results-container');
    const query = input.value.trim();

    if (!query) return;

    container.innerHTML = '<p style="text-align:center; color:#ccc; margin-top:20px;">Searching...</p>';
    input.blur(); 

    try {
        const response = await fetch(`${PIPED_API}/search?q=${query}&filter=music_videos`);
        const data = await response.json();
        
        container.innerHTML = '';
        
        data.items.slice(0, 20).forEach(item => {
            if (item.type !== 'stream') return;
            const videoId = item.url.split('v=')[1];
            const cleanTitleText = cleanTitle(item.title);

            const card = document.createElement('div');
            card.className = 'item-card';
            card.innerHTML = `
                <img src="${item.thumbnail}" onclick="playTrack('${videoId}', '${cleanTitleText}', '${item.uploaderName}')">
                <div class="item-info" onclick="playTrack('${videoId}', '${cleanTitleText}', '${item.uploaderName}')">
                    <h4>${cleanTitleText}</h4>
                    <p>${item.uploaderName}</p>
                </div>
                <button class="action-btn" onclick="saveToLibrary('${videoId}', '${cleanTitleText}', '${item.uploaderName}', '${item.thumbnail}')">
                    <i class="far fa-heart"></i>
                </button>
            `;
            container.appendChild(card);
        });

    } catch (error) {
        container.innerHTML = '<p style="text-align:center; color:red;">Network Error. Please try again.</p>';
    }
}

function cleanTitle(str) {
    return str.replace(/'/g, "").replace(/"/g, "");
}

// 3. Playback Logic
function playTrack(id, title, artist) {
    if(!player || !player.loadVideoById) return;
    // Load and play
    player.loadVideoById(id);
    titleDisplay.innerText = title;
    artistDisplay.innerText = artist;
}

function togglePlay() {
    if(!player) return;
    if (isPlaying) player.pauseVideo();
    else player.playVideo();
}

function startTimer() {
    stopTimer(); // Ensure only one timer runs
    progressTimer = setInterval(() => {
        if(player && player.getCurrentTime && player.getDuration) {
            const duration = player.getDuration();
            if(duration > 0) {
                const pct = (player.getCurrentTime() / duration) * 100;
                progressBar.style.width = pct + '%';
            }
        }
    }, 1000);
}

function stopTimer() {
    if(progressTimer) clearInterval(progressTimer);
}

// 4. Library System
function saveToLibrary(id, title, artist, thumb) {
    if(library.some(t => t.id === id)) return alert('Already in library');
    library.push({ id, title, artist, thumb });
    localStorage.setItem('streamFlowLib', JSON.stringify(library));
    renderLibrary();
}

function renderLibrary() {
    const container = document.getElementById('library-container');
    if(library.length === 0) {
        container.innerHTML = `<div class="empty-state"><i class="far fa-heart"></i><p>Your library is empty.</p></div>`;
        return;
    }
    container.innerHTML = '';
    library.forEach((track, index) => {
        const card = document.createElement('div');
        card.className = 'item-card';
        card.innerHTML = `
            <img src="${track.thumb}" onclick="playTrack('${track.id}', '${track.title}', '${track.artist}')">
            <div class="item-info" onclick="playTrack('${track.id}', '${track.title}', '${track.artist}')">
                <h4>${track.title}</h4>
                <p>${track.artist}</p>
            </div>
            <button class="action-btn saved" onclick="removeTrack(${index})"><i class="fas fa-trash"></i></button>
        `;
        container.appendChild(card);
    });
}

function removeTrack(index) {
    library.splice(index, 1);
    localStorage.setItem('streamFlowLib', JSON.stringify(library));
    renderLibrary();
}

function clearLibrary() {
    if(confirm("Delete all songs?")) {
        library = [];
        localStorage.setItem('streamFlowLib', JSON.stringify(library));
        renderLibrary();
    }
}

// 5. UI Logic
function switchTab(tab) {
    document.querySelectorAll('.view').forEach(el => el.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.getElementById(tab + '-view').classList.add('active');
    const btnIndex = tab === 'home' ? 0 : 1;
    document.querySelectorAll('.nav-item')[btnIndex].classList.add('active');
    if(tab === 'library') renderLibrary();
}

// Enter key search support
document.getElementById('search-input').addEventListener("keypress", function(event) {
  if (event.key === "Enter") {
    event.preventDefault();
    searchMusic();
  }
});

// Initial Load
renderLibrary();
