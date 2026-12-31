// ============================================================
//  EASY EDITING FILE — Everything you might want to change!
// ============================================================

export const CONFIG = {
  // Countdown target: midnight on Jan 1, 2027 in India (IST, +05:30)
  // Add ?preview=1 to the URL while testing to skip the countdown.
  targetDate: '2027-01-01T00:00:00+05:30',

  // Names
  playerName: 'Yajushi',
  partnerName: 'Aham',

  // Countdown & Welcome text
  countdownTitle: 'For Yajushi 💗',
  countdownSubtitle: 'Counting down to 2027 together',
  newYearTitle: 'Happy New Year 2027',
  newYearSubtitle: 'I made this little island just for you.',
  beginButton: 'Tap to begin',

  // Welcome arch at the wooden dock
  dockWelcomeText: 'Welcome Yajushi & Aham',

  // Dance floor neon sign
  danceSignText: 'Dance With Me',

  // Hints shown gently at the top of the screen
  hints: {
    start: 'Follow the glowing path to the Memory House',
    memoryHouse: 'Explore the Memory House — step near photos or the video screen',
    afterMemory: 'The glowing heart on the sand is now unlocked! Visit the Dance Floor, Ferris Wheel, Yacht, or head to the heart.',
    dance: 'Dancing together under the stars!',
    ferris: 'Enjoy the view of our little island',
    yacht: 'Just you, me, and the sea',
    proposalLocked: 'Visit the Memory House first to unlock this heart',
  },

  // Proposal cinematic text
  proposalQuestion: 'Yajushi, will you be mine?',
  yesButton: 'Yes 💗',
  timeButton: 'Give me time',

  // Ending messages
  yesTitle: 'Happy New Year, Yajushi 💗',
  yesMessage:
    'Thank you for being my favorite part of every day. Here is to 2027 and every year after — laughing, dreaming, and building memories side by side. With all my love, Aham.',

  timeTitle: 'No rush at all, Yajushi',
  timeMessage:
    'Take all the time you need. Happy New Year, Yajushi. I am always glad to share this moment with you.',

  playAgainButton: 'Play again',

  // Music file paths (placed inside public/assets/music/)
  // The site works cleanly without errors even if these files are missing.
  music: {
    background: './assets/music/background.mp3',
    proposal: './assets/music/proposal.mp3',
  },

  // Photos shown in the Memory House (placed inside public/assets/photos/)
  // Pretty placeholders appear until you add your own JPG/PNG files.
  photos: [
    {
      file: './assets/photos/photo1.jpg',
      title: 'Our First Smile',
      caption: 'The moment everything started feeling brighter.',
    },
    {
      file: './assets/photos/photo2.jpg',
      title: 'Favorite Evening',
      caption: 'Talking for hours like time forgot to move.',
    },
    {
      file: './assets/photos/photo3.jpg',
      title: 'Little Adventures',
      caption: 'Every ordinary day turns special with you.',
    },
    {
      file: './assets/photos/photo4.jpg',
      title: 'Here’s to 2027',
      caption: 'So many more memories waiting for us.',
    },
  ],

  // Videos shown on the Memory House screen (placed inside public/assets/videos/)
  // Use MP4 (H.264) for best phone compatibility.
  videos: [
    {
      file: './assets/videos/video1.mp4',
      title: 'A Little Memory',
      caption: 'Press play — the background music softens while it plays.',
    },
  ],
};
