// ============================================================
//  EASY EDITING FILE — Everything you might want to change!
// ============================================================

export const CONFIG = {
  // Countdown target: midnight on Jan 1, 2027 in India (IST, +05:30)
  // Add ?preview=1 to the URL while testing to skip ONLY the countdown
  // (never skips the name password pop-up!).
  targetDate: '2027-01-01T00:00:00+05:30',

  // Secret name password (case-insensitive, extra spaces ignored)
  secretName: 'Yajushi',

  // Character names (shown ONLY after the correct name is entered)
  playerName: 'Yajushi',
  partnerName: 'Aham',

  // Countdown screen text (NO name anywhere here!)
  countdownTitle: 'New Year 2027 Surprise ✨',
  countdownSubtitle: 'Something special unlocks at midnight',

  // Name password screen text (NO hint or reveal of the name!)
  passwordTitle: 'Enter your name to open your surprise',
  passwordButton: 'Open',
  passwordWrongMessage: 'Oops, this surprise is for someone special. Try again.',

  // Welcome screen (shown AFTER correct name is entered)
  newYearTitle: 'Happy New Year, Yajushi',
  newYearSubtitle: 'Welcome to our New Year 2027 festival island!',
  beginButton: 'Tap to begin',

  // Welcome arch at the wooden dock
  dockWelcomeText: 'Happy New Year 2027',

  // Dance floor neon sign
  danceSignText: 'Dance With Me',

  // Friendship Corner text
  friendshipMessage: 'I love you, my bestie! Happy New Year 2027',
  friendshipFireworkText: 'Yajushi & Aham, Besties',

  // Optional New Year note (leave empty '' to hide the envelope completely).
  // Paste your note inside the quotes below when you are ready!
  newYearNote: '',

  // Hints shown gently at the top of the screen
  hints: {
    start: 'Collect 10 glowing stars to unlock the museum! Or explore the yacht, Ferris wheel & dance floor.',
    museumUnlocked: 'Congratulations! The museum is now unlocked — head inside!',
    dance: 'Dancing together under the New Year lights!',
    ferris: 'Enjoy the view of our festival island!',
    yacht: 'Look at the northern lights over the sea ✨',
    friendship: 'A cheerful New Year surprise for my best friend!',
    museumLocked: 'Collect 10 stars to unlock the museum!',
  },

  // Music file path (exact filename inside public/assets/music/)
  music: {
    background: './assets/music/A Thousand Years - Christina Perri [ Lyrics + Vietsub ].mp3',
  },

  // Surprise Gift Box Notes
  giftNotes: [
    {
      title: 'Gift #1: Always Got Your Back',
      message: 'No matter how wild life gets, you always have a best friend cheering for you. Happy 2027!',
    },
    {
      title: 'Gift #2: Best Laughs Ever',
      message: 'Thank you for all the inside jokes, random chats, and turning boring days into the best memories.',
    },
    {
      title: 'Gift #3: Cheers to 2027',
      message: 'May this year bring you huge wins, peace, good vibes, and endless reasons to smile!',
    },
  ],

  // ALL real photos from public/assets/photos/ (exact case-sensitive filenames)
  photos: [
    {
      file: './assets/photos/WhatsApp Image 2026-12-31 at 16.47.450.jpeg',
      title: 'Bestie Memory 1',
      caption: 'One of my favorite moments together.',
    },
    {
      file: './assets/photos/WhatsApp Image 2026-12-31 at 16.47.48.jpeg',
      title: 'Bestie Memory 2',
      caption: 'Good times and endless laughs.',
    },
    {
      file: './assets/photos/WhatsApp Image 2026-12-31 at 16.47.49.jpeg',
      title: 'Bestie Memory 3',
      caption: 'Here is to many more memories in 2027!',
    },
  ],

  // ALL real videos from public/assets/videos/ (landscape MP4 with sound!)
  videos: [
    {
      file: './assets/videos/WhatsApp Video 2026-12-31 at 16.55.44.mp4',
      title: 'Special Memory Video',
      caption: 'Turn up your volume and enjoy this memory ✨',
    },
  ],
};
