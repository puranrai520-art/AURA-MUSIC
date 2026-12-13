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
  {
    id: "itunes-1352484512",
    title: "Tujhe Dekha To",
    artist: "Lata Mangeshkar & Kumar Sanu",
    album: "Dilwale Dulhania Le Jayenge",
    collectionId: 1352481624,
    trackNumber: 18,
    duration: 304,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music62/v4/46/58/97/465897ed-fe10-e218-4cac-02c69ca36ad0/191773207717.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c0/9e/90/c09e900e-8320-0334-999a-46d9058f2efa/mzaf_9198645070310953989.plus.aac.p.m4a",
    canDownload: false,
    moods: ["90s Gold", "Chill", "Late Night"],
    genre: "90s Bollywood",
    bpm: 98,
    artistBio: "Evergreen 90s Bollywood classic sung by Kumar Sanu & Lata Mangeshkar.",
  },
  {
    id: "itunes-1340749968",
    title: "Pehla Nasha",
    artist: "Udit Narayan & Sadhana Sargam",
    album: "Jo Jeeta Wohi Sikandar",
    collectionId: 1340749725,
    trackNumber: 4,
    duration: 291,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/96/c9/3a/96c93aa7-1872-8297-493a-2fc72d540af0/191773221072.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/44/c0/47/44c0470f-549d-9f96-1b06-beea0bd4a117/mzaf_8942075061405540109.plus.aac.p.m4a",
    canDownload: false,
    moods: ["90s Gold", "Chill"],
    genre: "90s Bollywood",
    bpm: 92,
    artistBio: "Timeless 90s romantic anthem by Udit Narayan & Sadhana Sargam.",
  },
  {
    id: "itunes-1128728590",
    title: "Chura Ke Dil Mera",
    artist: "Kumar Sanu & Alka Yagnik",
    album: "Main Khiladi Tu Anari",
    collectionId: 1128728256,
    trackNumber: 1,
    duration: 469,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/68/8e/23/688e230e-bb21-815e-0c41-8b8f21ef0205/cover.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/65/1b/6d/651b6d04-5181-8367-c187-914eb7266765/mzaf_14254664281737349492.plus.aac.p.m4a",
    canDownload: false,
    moods: ["90s Gold", "Energize"],
    genre: "90s Bollywood",
    bpm: 112,
    artistBio: "Iconic 90s chartbuster duet from Kumar Sanu & Alka Yagnik.",
  },
  {
    id: "itunes-1826848930",
    title: "295",
    artist: "Sidhu Moose Wala & The Kidd",
    album: "Moosetape",
    collectionId: 1826848583,
    trackNumber: 30,
    duration: 270,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/e3/5e/ba/e35eba7a-446c-c244-471d-ec8d0b9fda76/ticket.lkzganel.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ae/ad/3f/aead3f93-8b0a-7a7c-280e-4225268d7849/mzaf_9769062229459516690.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Workout", "Energize"],
    genre: "Punjabi Hip-Hop",
    bpm: 102,
    artistBio: "Legendary Punjabi hip-hop anthem from Sidhu Moose Wala's Moosetape.",
  },
  {
    id: "itunes-1538003843",
    title: "Levitating",
    artist: "Dua Lipa",
    album: "Future Nostalgia",
    collectionId: 1538003494,
    trackNumber: 5,
    duration: 204,
    artwork:
      "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6c/11/d6/6c11d681-aa3a-d59e-4c2e-f77e181026ab/190295092665.jpg/600x600bb.jpg",
    source: "itunes",
    streamUrl:
      "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/59/dc/4d/59dc4dda-93ff-8f1c-c536-f005f6ea6af5/mzaf_3066686759813252385.plus.aac.p.m4a",
    canDownload: false,
    moods: ["Energize", "Workout"],
    genre: "English Pop",
    bpm: 103,
    artistBio: "Global synth-disco pop smash from Dua Lipa's Future Nostalgia.",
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
    id: "pl-90s-gold",
    name: "90s Bollywood Gold",
    description: "Kumar Sanu, Udit Narayan, Lata & Alka classics",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music62/v4/46/58/97/465897ed-fe10-e218-4cac-02c69ca36ad0/191773207717.jpg/600x600bb.jpg",
    trackIds: ["itunes-1352484512", "itunes-1340749968", "itunes-1128728590"],
    kind: "playlist",
    pinned: true,
  },
  {
    id: "pl-global-english",
    name: "Global English Hits",
    description: "The Weeknd, Dua Lipa, Coldplay & pop icons",
    cover:
      "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6c/11/d6/6c11d681-aa3a-d59e-4c2e-f77e181026ab/190295092665.jpg/600x600bb.jpg",
    trackIds: ["itunes-1538003843", "itunes-1440870374"],
    kind: "playlist",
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
    id: "artist-sidhu-moose-wala",
    name: "Sidhu Moose Wala",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/f559ebe3851db26a6a47a76b1d95748f/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/f559ebe3851db26a6a47a76b1d95748f/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Punjabi · Hip-Hop",
    monthlyListeners: "27.4M monthly listeners",
    bio: "Iconic Punjabi lyricist and powerhouse behind timeless anthems like 295 and The Last Ride.",
  },
  {
    id: "artist-kumar-sanu",
    name: "Kumar Sanu",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/7ad58f1c03087a082e22a718acc3f1fc/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/7ad58f1c03087a082e22a718acc3f1fc/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "90s Bollywood · Melody",
    monthlyListeners: "22.8M monthly listeners",
    bio: "King of 90s Bollywood melody known for evergreen hits across DDLJ, Aashiqui, and Saajan.",
  },
  {
    id: "artist-udit-narayan",
    name: "Udit Narayan",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/287f18b3d4798dfff688a9246184b084/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/287f18b3d4798dfff688a9246184b084/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "90s Bollywood · Classics",
    monthlyListeners: "21.5M monthly listeners",
    bio: "Legendary playback voice behind 90s & 2000s Hindi cinema classics.",
  },
  {
    id: "artist-sonu-nigam",
    name: "Sonu Nigam",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/812220125c4f0db57050438b65afcf78/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/812220125c4f0db57050438b65afcf78/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Bollywood · Soul",
    monthlyListeners: "23.1M monthly listeners",
    bio: "Versatile Indian playback icon celebrated for Kal Ho Naa Ho, Sandese Aate Hain, and soulful ballads.",
  },
  {
    id: "artist-lata-mangeshkar",
    name: "Lata Mangeshkar",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/837d46f90f541736e07817f463317c80/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/837d46f90f541736e07817f463317c80/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Evergreen Hindi · 90s",
    monthlyListeners: "19.6M monthly listeners",
    bio: "The Nightingale of India whose timeless voice defined generations of Hindi cinema.",
  },
  {
    id: "artist-kishore-kumar",
    name: "Kishore Kumar",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/5972263348ad902e29a4749e748ff452/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/5972263348ad902e29a4749e748ff452/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Retro Bollywood · Evergreen",
    monthlyListeners: "18.4M monthly listeners",
    bio: "Unmatched Bollywood legend behind soulful melodies and timeless retro grooves.",
  },
  {
    id: "artist-shreya-ghoshal",
    name: "Shreya Ghoshal",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/3bb832d37d10ff2affcfa9afdc7c68a0/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/3bb832d37d10ff2affcfa9afdc7c68a0/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Bollywood · Classical",
    monthlyListeners: "31.2M monthly listeners",
    bio: "India's celebrated vocalist crafting timeless romantic & classical cinema hits.",
  },
  {
    id: "artist-atif-aslam",
    name: "Atif Aslam",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/0ea90444148fff9c11d77f06a344724e/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/0ea90444148fff9c11d77f06a344724e/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Hindi Rock · Soul",
    monthlyListeners: "25.9M monthly listeners",
    bio: "Powerhouse vocalist renowned for Tera Hone Laga Hoon, Tajdar-e-Haram, and soulful ballads.",
  },
  {
    id: "artist-dua-lipa",
    name: "Dua Lipa",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/877872aaf75694f11d53c318700ab2b5/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/877872aaf75694f11d53c318700ab2b5/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "English Pop · Dance",
    monthlyListeners: "74.2M monthly listeners",
    bio: "Grammy-winning global pop icon blending disco basslines with stadium hooks.",
  },
  {
    id: "artist-ed-sheeran",
    name: "Ed Sheeran",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/d6bb84390641d8ae9118228d9544e53d/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/d6bb84390641d8ae9118228d9544e53d/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "English Pop · Acoustic",
    monthlyListeners: "82.6M monthly listeners",
    bio: "Chart-topping singer-songwriter known for Shape of You, Perfect, and Sapphire.",
  },
  {
    id: "artist-coldplay",
    name: "Coldplay",
    avatar:
      "https://cdn-images.dzcdn.net/images/artist/3087954bca22f306324912e5ac8375c3/1000x1000-000000-80-0-0.jpg",
    banner:
      "https://cdn-images.dzcdn.net/images/artist/3087954bca22f306324912e5ac8375c3/1000x1000-000000-80-0-0.jpg",
    verified: true,
    genre: "Alternative · Stadium Rock",
    monthlyListeners: "89.1M monthly listeners",
    bio: "Atmospheric stadium icons behind Viva La Vida, Yellow, and A Sky Full of Stars.",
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
  "Kumar Sanu 90s",
  "Udit Narayan Hits",
  "Kesariya",
  "Lalkaara",
  "295 Sidhu Moose Wala",
  "Softly Karan Aujla",
  "Arijit Singh",
  "Dua Lipa",
  "Coldplay",
  "The Weeknd",
];
