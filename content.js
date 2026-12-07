// All portfolio copy lives here. Facts come from Krishna_Sharma_Resume.pdf;
// the voice (lowercase labels, short lines, light humour) is the only thing changed.
// Edit this file to change the text; App.js only handles layout and motion.

export const profile = {
  name: ['Krishna', 'Sharma'],
  location: 'jammu, j&k, india',
  whoami: 'cv + iot engineer. 3rd year. still building.',
  // [before, highlighted, after]
  intro: [
    'I build computer-vision models and IoT systems that ',
    'watch over stuff outdoors',
    ': a highway that slides, trains that wear down, murky water full of fish.',
  ],
  degree: 'B.Tech, IT & Mathematical Innovation · University of Jammu · 2024 – 2028',
  emailPersonal: 'sharmakrishna13102004@gmail.com',
  emailWork: 'krishna17dyd24@jammuuniversity.ac.in',
  linkedin: 'https://linkedin.com/in/krishna-sharma-586a25307',
  linkedinLabel: 'linkedin.com/in/krishna-sharma-586a25307',
  site: 'https://krishnasharmaaaa.github.io',
  siteLabel: 'krishnasharmaaaa.github.io',
};

export const sections = {
  work: { sub: 'research + industry', title: 'work' },
  builds: { sub: 'selected projects', title: 'builds' },
  wins: { sub: 'awards, certs, side quests', title: 'receipts' },
  skills: { sub: 'what’s in the bag', title: 'toolbox' },
  hi: { sub: 'open inbox', title: 'say hi' },
};

export const stats = [
  { value: '2nd', label: 'Innovathon 2.0, IoT theme. 40 of 483 teams made the cut.' },
  { value: '10+', label: 'train parts detected in AIREX phase 1.' },
  { value: '18/18', label: 'tests passed by the 8085 traffic light sim.' },
  { value: '13', label: 'projects, from RSA in C to a Flutter streaming app still in the works.' },
];

export const marquee = [
  'PyTorch', 'OpenCV', 'YOLOv11', 'GANs', 'Res U-Net', 'LoRaWAN',
  'Flutter', 'React', 'Linux', 'QGIS', 'C/C++', 'Firebase',
];

export const experience = [
  {
    org: 'IIT Jammu',
    role: 'Research Intern',
    dates: 'Jun 2025 – Jun 2026',
    points: [
      'Built and trained deep learning and image segmentation pipelines under Dr. Badri Narayan Subudhi, Associate Professor.',
      'Made an underwater prominent-fish detection and enhancement system on a custom GAN.',
      'Scraped the dataset, then tuned feature extraction and preprocessing so the model holds up in low-visibility water.',
    ],
  },
  {
    org: 'UniConverge Technologies, Noida',
    role: 'IoT Intern',
    dates: 'Jun 2026 – Jul 2026',
    points: [
      'Worked on Industry 4.0 and IoT frameworks for automated sensor telemetry and predictive maintenance.',
      'Designed real-time anomaly detection workflows that watch equipment health and cut downtime.',
    ],
  },
];

export const featured = [
  {
    title: 'OjasEWS · NH44 landslide early warning',
    meta: 'Team SAVERA · Innovathon 2.0 · Nov 2026 · 2nd place',
    tags: ['IoT', 'Digital Twin', 'OjasOS', 'Linux'],
    body: 'An early warning system for rainfall-induced landslides near Samroli on the NH44 highway. IoT sensing and a digital twin feed a custom Linux-based OjasOS dashboard.',
  },
  {
    title: 'AIREX · Indian Railways computer vision',
    meta: 'with my internship team at UniConverge',
    tags: ['YOLOv8n', 'YOLOv11n', 'RT-DETR', 'Eff-Det', 'OpenCV'],
    body: 'An Indian Railways project awarded to UniConverge Technologies and IoT Academy. Models for automated defect detection. Phase 1 spotted 10+ train components: wheels, end cap screws, yaw dampers, vertical dampers and brake indicators.',
  },
  {
    title: 'SlideSense AI · landslide segmentation',
    meta: 'ongoing team project',
    tags: ['Python', 'PyTorch', 'Res U-Net', 'LoRaWAN', 'QGIS'],
    body: 'A custom Res U-Net that segments landslides in satellite and aerial images, paired with a low-cost LoRaWAN sensor network for mountain highway monitoring.',
  },
  {
    title: 'Underwater fish detection + enhancement',
    meta: 'IIT Jammu',
    tags: ['Pix2Pix GAN', 'PyTorch'],
    body: 'GAN-based fish detection and enhancement for low-visibility underwater images, trained on a dataset assembled by web scraping.',
  },
];

export const moreProjects = [
  {
    title: 'Automated Object-Based Billing System',
    tags: 'YOLOv8 · ReactJS · OpenCV',
    body: 'Checkout without barcodes. A YOLOv8 backend detects, classifies and bills items in real time through a ReactJS frontend.',
  },
  {
    title: 'YOLOv11 Railway Gap Counting',
    tags: 'YOLOv11 · Python',
    body: 'Finds and counts gaps in railway footage.',
  },
  {
    title: 'Zero-Net-Chat · offline LAN chat',
    tags: 'Python · JavaScript',
    body: 'Chat and file sharing over a local network through a host server. No internet needed. Has QR join and a host console.',
  },
  {
    title: 'MathLab · graph theory lab',
    tags: 'JavaScript · HTML',
    body: 'Poke at graph theory in the browser. Hosted live on GitHub Pages.',
  },
  {
    title: 'Graph-based puzzles and games',
    tags: 'Python',
    body: 'Maze solver (BFS shortest path), Sudoku (graph colouring) and Knight’s Tour (Hamiltonian path), each built around one graph idea.',
  },
  {
    title: '8085 traffic light controller',
    tags: '8085 · 8255 PPI · JavaScript',
    body: 'Team project: an 8085 with an 8255 PPI running traffic lamps, plus a browser simulation that passes 18 of 18 sequence and safety tests.',
  },
  {
    title: 'OTT streaming app',
    status: 'still building · in progress',
    tags: 'Flutter · Firebase · Cloudflare Stream · Razorpay',
    body: 'Flutter app with Firebase sign-in, Cloudflare Stream video and Razorpay payments.',
  },
  {
    title: 'Interactive koi pond',
    tags: 'JavaScript · Canvas',
    body: 'Dependency-free koi pond with touch interaction, weather and time-of-day settings. Live online.',
  },
  {
    title: 'RSA in C',
    tags: 'C',
    body: 'Key generation, encryption and decryption from scratch, to show how public-key crypto keeps messages private.',
  },
];

export const awards = [
  {
    title: 'Innovathon 2.0 · 2nd place · ₹15,000',
    meta: 'University of Jammu · Nov 2026',
    body: 'Team SAVERA took 2nd in the IoT theme (“Climate resilience with AI, drones and IoT”) of a national 36-hour hackathon, with OjasEWS. 40 of 483 teams were shortlisted.',
  },
  {
    title: 'DYD Buildathon 2026 · 2nd place',
    meta: 'University of Jammu (SIIEDC)',
    body: 'Team SAVERA, 2nd place again.',
  },
];

export const certifications = [
  { name: 'Claude Code 101 (Claude Academy)', issuer: 'Anthropic', date: 'Nov 2026' },
  { name: 'Introduction to Claude Cowork (Claude Academy)', issuer: 'Anthropic', date: 'Nov 2026' },
  { name: 'Drone Developer Certification Programme', issuer: 'Reliance Foundation', date: 'Nov 2026' },
  { name: 'AI Foundations', issuer: 'OpenAI', date: 'Sep 2026' },
  { name: 'Claude 101 (Claude Academy)', issuer: 'Anthropic', date: 'Sep 2026' },
  { name: 'Workshop on Eye Tracking & Attention', issuer: 'IIT Jammu', date: 'Nov 2024' },
];

export const leadership = [
  'Head of IT, The Delegate Club event, Dogra Group of Colleges, Jammu · Oct 2026',
  'Organising Committee, Innovathon 1.0 national hackathon, University of Jammu · Feb 2026',
  'Head of IT, YouthConverse (YuvaVerse), University of Jammu · Nov 2025',
  'Volunteer, MindSpark-2026 innovation showcase, SIIEDC · Oct 2026',
];

export const skills = [
  {
    group: 'ai/ml + computer vision',
    items: ['PyTorch', 'TensorFlow', 'Keras', 'OpenCV', 'Ultralytics YOLOv8 / YOLOv11', 'RT-DETR', 'Eff-Det', 'ByteTrack', 'Pix2Pix GANs', 'Res U-Net', 'MLFC architectures', 'Image segmentation', 'AI & LLM fundamentals', 'Prompt writing'],
  },
  {
    group: 'languages',
    items: ['Python', 'C/C++', 'JavaScript', 'Dart', 'SQL'],
  },
  {
    group: 'systems + tools',
    items: ['ReactJS', 'Flutter', 'Firebase Authentication', 'Cloudflare Stream', 'Razorpay', 'LoRaWAN', 'IoT telemetry', 'QGIS', 'Kepler.gl', 'IBM SPSS', 'Git', 'Linux', 'GIMP', 'Google Colab', 'VS Code', 'Android Studio'],
  },
];

export const contact = {
  lead: 'got cameras, sensors or mountains? let’s talk.',
  footerLeft: 'made in jammu · built with expo',
  footerRight: '© 2026 Krishna Sharma',
};
