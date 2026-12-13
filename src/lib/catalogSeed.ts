import { ArtistProfile, Playlist, Track } from "@/types/music";

export const SEED_TRACKS: Track[] = [
  {
    id: "itunes-1635013819",
    title: "Kesariya",
    artist: "Pritam & Arijit Singh",
    album: "Brahmastra",
    collectionId: 1635013814,
    trackNumber: 1,
    duration: 268,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/9f/13/ca/9f13ca3b-e533-03e0-f19a-f0aaa774581d/196589311191.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/38/4c/5c/384c5c8f-3ff8-e457-b2f7-3158ce108649/mzaf_12389299033886433185.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Chill", "Late Night"],
    genre: "Bollywood",
    bpm: 96,
    artistBio: "Pritam & Arijit Singh's chart-topping romantic anthem from Brahmāstra.",
  },
  {
    id: "itunes-1714131542",
    title: "Lalkara (feat. Sultaan)",
    artist: "Diljit Dosanjh",
    album: "Ghost",
    collectionId: 1714131533,
    trackNumber: 1,
    duration: 161,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/94/80/be/9480bec1-6ca2-5bae-a7da-d0e7c45633ce/859779847831_cover.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/8b/3e/03/8b3e0304-16a6-6ea6-800a-653af41d8cf0/mzaf_7225873578662047446.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Workout", "Energize"],
    genre: "Punjabi",
    bpm: 112,
    artistBio: "Hard-hitting Punjabi trap-bhangra banger off Diljit Dosanjh's Ghost.",
  },
  {
    id: "itunes-6840976618",
    title: "Softly",
    artist: "Karan Aujla & Ikky",
    album: "Making Memories",
    collectionId: 6840976616,
    trackNumber: 1,
    duration: 155,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/18/d2/f5/18d2f5df-7587-d690-8b55-10951cd45b8d/5054197755538_cover.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/cf/8b/2c/cf8b2c02-308f-fc18-2923-f2ad53767189/mzaf_9192924391156277201.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Chill", "Late Night"],
    genre: "Punjabi",
    bpm: 100,
    artistBio: "Smooth melodic Punjabi pop-rap groove produced by Ikky.",
  },
  {
    id: "itunes-1588418742",
    title: "Excuses",
    artist: "AP Dhillon & Gurinder Gill",
    album: "Excuses",
    collectionId: 1588418741,
    trackNumber: 1,
    duration: 176,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/47/47/ac/4747ac85-1658-64ae-bc82-220a4d6213d5/859747478890_cover.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/e8/84/c8/e884c82f-7136-54d8-6754-6b45c6968f29/mzaf_11726474689882106813.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Late Night", "Energize"],
    genre: "Punjabi Synth",
    bpm: 104,
    artistBio: "Nocturnal synth-driven Punjabi classic by AP Dhillon, Gurinder Gill & Intense.",
  },
  {
    id: "itunes-1692684884",
    title: "Tu Aake Dekhle",
    artist: "King",
    album: "The Carnival",
    collectionId: 1692684883,
    trackNumber: 1,
    duration: 270,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/f1/3b/99/f13b99e6-84f7-a5d8-1be7-e82ebcc6354f/3616408758275.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1a/67/58/1a6758bc-4a21-66f0-53eb-251a8fe02823/mzaf_7835817333695150569.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Chill", "Late Night"],
    genre: "Desi Hip-Hop",
    bpm: 94,
    artistBio: "Melodic late-night story from King's breakthrough album The Carnival.",
  },
  {
    id: "itunes-1687649539",
    title: "Cheques",
    artist: "Shubh",
    album: "Still Rollin",
    collectionId: 1687649537,
    trackNumber: 1,
    duration: 184,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dc/46/a9/dc46a9c9-794e-2d7a-1afb-97eb4ae0fff6/197188915704.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/5f/e9/8a/5fe98aa5-660a-2f91-b53d-558fdb9ef50b/mzaf_5845186979219129320.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Workout", "Energize"],
    genre: "Punjabi Hip-Hop",
    bpm: 108,
    artistBio: "Bass-heavy Punjabi anthem from Shubh's Still Rollin.",
  },
  {
    id: "itunes-1440870374",
    title: "Starboy (feat. Daft Punk)",
    artist: "The Weeknd",
    album: "Starboy",
    collectionId: 1440870373,
    trackNumber: 1,
    duration: 230,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/b5/92/bb/b592bb72-52e3-e756-9b26-9f56d08f47ab/16UMGIM67864.rgb.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/11/71/d6/1171d6ad-3c96-e027-2af6-58028426588c/mzaf_15137631797407745471.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Energize", "Late Night"],
    genre: "Synth-Pop",
    bpm: 186,
    artistBio: "Iconic dark-synth collaboration between The Weeknd and Daft Punk.",
  },
  {
    id: "itunes-1123241845",
    title: "Kun Faya Kun",
    artist: "A.R. Rahman, Javed Ali & Mohit Chauhan",
    album: "Rockstar",
    collectionId: 1123241840,
    trackNumber: 1,
    duration: 471,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/56/ac/41/56ac41f7-99f3-3eae-3b07-443167292c4e/8902894697408_cover.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ce/72/5e/ce725e63-6977-b281-3766-fff46d6e0c07/mzaf_7464998292185183397.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Focus", "Chill"],
    genre: "Sufi · Soul",
    bpm: 84,
    artistBio: "Soulful acoustic masterpiece from A.R. Rahman's Rockstar soundtrack.",
  },
];

export const SEED_PLAYLISTS: Playlist[] = [
  {
    id: "pl-liked",
    name: "Liked Songs",
    description: "Your favorite tracks in one place",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/9f/13/ca/9f13ca3b-e533-03e0-f19a-f0aaa774581d/196589311191.jpg/600x600bb.jpg",
    trackIds: ["itunes-1635013819", "itunes-1714131542", "itunes-6840976618"],
    kind: "playlist",
    pinned: true,
  },
  {
    id: "pl-punjabi-bass",
    name: "Punjabi Bass & Vibe",
    description: "Diljit, Karan Aujla, AP Dhillon & Shubh",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/94/80/be/9480bec1-6ca2-5bae-a7da-d0e7c45633ce/859779847831_cover.jpg/600x600bb.jpg",
    trackIds: [
      "itunes-1714131542",
      "itunes-6840976618",
      "itunes-1588418742",
      "itunes-1687649539",
    ],
    kind: "playlist",
    pinned: true,
  },
  {
    id: "pl-late-night",
    name: "Late Night Drive",
    description: "Midnight Hindi, synth & hip-hop",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/b5/92/bb/b592bb72-52e3-e756-9b26-9f56d08f47ab/16UMGIM67864.rgb.jpg/600x600bb.jpg",
    trackIds: [
      "itunes-1440870374",
      "itunes-1588418742",
      "itunes-1692684884",
      "itunes-1635013819",
    ],
    kind: "playlist",
  },
  {
    id: "pl-arijit-essentials",
    name: "Arijit Singh Hits",
    description: "Romantic ballads & soul anthems",
    cover: "/images/artists/arijit-singh.jpg",
    trackIds: ["itunes-1635013819", "itunes-1123241845", "itunes-1692684884"],
    kind: "playlist",
    pinned: true,
  },
  {
    id: "pl-soul-focus",
    name: "Acoustic & Soul",
    description: "Calm, soulful Hindi & acoustic picks",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/56/ac/41/56ac41f7-99f3-3eae-3b07-443167292c4e/8902894697408_cover.jpg/600x600bb.jpg",
    trackIds: ["itunes-1123241845", "itunes-1635013819", "itunes-1692684884"],
    kind: "playlist",
  },
];

export const SEED_ARTISTS: ArtistProfile[] = [
  {
    id: "artist-diljit-dosanjh",
    name: "Diljit Dosanjh",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/79b85e695e0ca6529e56bf3b628e92bd/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/79b85e695e0ca6529e56bf3b628e92bd/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Punjabi · Pop",
    monthlyListeners: "24.6M monthly listeners",
    bio: "Global Punjabi superstar blending bhangra, trap basslines, and stadium pop anthems.",
  },
  {
    id: "artist-karan-aujla",
    name: "Karan Aujla",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/a91a1d5ea91e85e4f0966569b50e8d6a/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/a91a1d5ea91e85e4f0966569b50e8d6a/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Punjabi · Hip-Hop",
    monthlyListeners: "21.2M monthly listeners",
    bio: "Punjabi lyricist and hitmaker known for razor-sharp hooks and hard-hitting 808 beats.",
  },
  {
    id: "artist-ap-dhillon",
    name: "AP Dhillon",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/52594ac9fa763dc163ed13d21cb130ec/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/52594ac9fa763dc163ed13d21cb130ec/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Punjabi · Synthwave",
    monthlyListeners: "18.9M monthly listeners",
    bio: "Indo-Canadian artist merging moody nocturnal synthwave with Punjabi vocals.",
  },
  {
    id: "artist-arijit-singh",
    name: "Arijit Singh",
    avatar: "/images/artists/arijit-singh.jpg",
    banner: "/images/artists/arijit-singh.jpg",
    verified: true,
    genre: "Bollywood · Soul",
    monthlyListeners: "44.8M monthly listeners",
    bio: "Iconic contemporary Indian playback singer celebrated for soaring acoustic and nocturnal ballads.",
  },
  {
    id: "artist-king",
    name: "King",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/2a898df57686dbc956e158c60c93f5f4/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/2a898df57686dbc956e158c60c93f5f4/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Desi Hip-Hop · Pop",
    monthlyListeners: "19.4M monthly listeners",
    bio: "Genre-bending Indian rapper and melodic storyteller crafting chart-topping late-night anthems.",
  },
  {
    id: "artist-the-weeknd",
    name: "The Weeknd",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/581693b4724a7fcfa754455101e13a44/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/581693b4724a7fcfa754455101e13a44/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Synth-Pop · R&B",
    monthlyListeners: "112M monthly listeners",
    bio: "Obsidian neon synthwave visionary known for nocturnal 80s-inspired stadium anthems.",
  },
];

export const VIBE_CARDS = [
  {
    id: "vibe-hindi-lofi",
    title: "Hindi Lo-Fi",
    subtitle: "Monsoon keys & late-night vinyl",
    query: "Arijit Singh lofi",
    mood: "Chill" as const,
    gradient: "from-purple-600/30 via-fuchsia-900/20 to-[#11141D]",
    accent: "#C084FC",
  },
  {
    id: "vibe-punjabi",
    title: "Punjabi Bass",
    subtitle: "Diljit, Karan Aujla & AP Dhillon",
    query: "Diljit Dosanjh",
    mood: "Workout" as const,
    gradient: "from-amber-500/30 via-red-900/20 to-[#11141D]",
    accent: "#F59E0B",
  },
  {
    id: "vibe-hiphop",
    title: "Desi Hip-Hop",
    subtitle: "Crisp 808s & kinetic flows",
    query: "King",
    mood: "Energize" as const,
    gradient: "from-rose-500/30 via-orange-900/20 to-[#11141D]",
    accent: "#FB7185",
  },
  {
    id: "vibe-focus",
    title: "Sufi & Soul",
    subtitle: "Acoustic serenity & depth",
    query: "A.R. Rahman",
    mood: "Focus" as const,
    gradient: "from-sky-500/30 via-indigo-900/20 to-[#11141D]",
    accent: "#FF2E54",
  },
];

export const TRENDING_SEARCHES = [
  "Kesariya",
  "Lalkaara",
  "Softly Karan Aujla",
  "AP Dhillon",
  "Arijit Singh",
  "Shubh Cheques",
  "The Weeknd",
];
