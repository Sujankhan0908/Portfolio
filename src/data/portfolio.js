// Content strictly sourced from https://portfolio-sujan-khan.vercel.app/
// Title requested explicitly by user: "R3F full stack developer"
// Ball Stack Web Game has no live link yet.

export const PROFILE = {
  name: 'Sujan Khan Pathan',
  shortName: 'Sujan Khan',
  title: 'R3F full stack developer',
  location: 'Vadodara, Gujarat, India',
  welcome: 'Welcome to my portfolio!',
  email: 'sujankhan0908@gmail.com',
  emailHref: 'mailto:sujankhan0908@gmail.com',
  linkedin: 'https://linkedin.com/in/sujan-khan/',
  github: 'https://github.com/iamsk0009',
  phone: '+91 9974665177',
  phoneHref: 'tel:+919974665177',
  copyright: 'Copyright © 2024 - Sujan Khan',
}

export const ABOUT = {
  paragraphs: [
    'Front-end developer specializing in immersive 3D web experiences using Three.js, WebGL, and JavaScript. I enjoy creating interactive websites, shader-based animations, and visually engaging user interfaces that combine creativity with performance.',
    'Currently pursuing B.Tech in Information Technology, I have hands-on experience developing responsive web applications, real-time 3D projects, and browser-based interactive experiences. My work focuses on smooth animations, optimized rendering, and modern UI/UX design principles.',
    'I have completed internships as a Front-End Developer and Three.js Developer, where I worked on responsive interfaces, WebGL graphics, particle systems, and animation effects using JavaScript and GLSL.',
  ],
  education: [
    {
      school: 'Parul Institute of Engineering & Technology',
      degree: 'Bachelor of Technology in Information Technology',
      period: '2024 - Present',
      url: 'https://paruluniversity.ac.in/',
    },
    {
      school: 'Parul Polytechnic Institute',
      degree: 'Diploma in Information Technology',
      period: '2021 - 2024',
      url: 'https://paruluniversity.ac.in/',
    },
    {
      school: 'Shreyas Vidyalaya',
      degree: 'Secondary Education (10th)',
      period: '2020 - 2021',
      url: null,
    },
  ],
}

export const PROJECTS = {
  tshirt: {
    id: 'tshirt',
    ringLabel: 'T-shirt',
    chapterTitle: '3D T-Shirt Configurator',
    description:
      'Developed an interactive 3D T-shirt customization application using Three.js and WebGL. Users can change colors, upload textures, and interact with the 3D model in real time with smooth animations and responsive controls.',
    tech: ['Three.js', 'WebGL', 'JavaScript', 'GLSL', 'HTML', 'CSS'],
    url: 'https://tee-craft-studio.vercel.app/',
  },
  chair: {
    id: 'chair',
    ringLabel: 'Chair',
    chapterTitle: '3D Chair Configurator',
    description:
      'Built a modern 3D chair configurator that allows users to customize chair materials, colors, and viewing angles in real time. Focused on smooth rendering, realistic lighting, and interactive user experience.',
    tech: ['Three.js', 'JavaScript', 'WebGL', 'HTML', 'CSS'],
    url: 'https://chair-configurator-sandy.vercel.app/',
  },
  ballstack: {
    id: 'ballstack',
    ringLabel: 'Ball Stack',
    chapterTitle: 'Ball Stack Web Game',
    description:
      'Created a browser-based 3D stacking game inspired by physics gameplay. Implemented collision detection, score tracking, smooth transitions, and interactive animations for an engaging gaming experience.',
    tech: ['Three.js', 'JavaScript', 'WebGL', 'HTML', 'CSS'],
    url: null, // No live link yet
  },
  fireworks: {
    id: 'fireworks',
    ringLabel: 'Fireworks',
    chapterTitle: 'Three.js Fireworks Experience',
    description:
      'Designed a realistic fireworks simulation using custom GLSL shaders, particle systems, and mouse interaction. Added multicolored explosions, trails, glow effects, and smooth animations for an immersive visual experience.',
    tech: ['Three.js', 'GLSL', 'ShaderMaterial', 'JavaScript'],
    url: 'https://fireworks-sk.vercel.app/',
  },
}

export const GAME_RINGS = [PROJECTS.tshirt, PROJECTS.chair, PROJECTS.fireworks]

export const EXPERIENCE = [
  {
    company: 'Equanimous Technologies',
    role: 'Three.js Developer Intern',
    period: 'April 2025 - June 2025',
    url: null,
    highlights: [
      'Built interactive 3D web applications using Three.js, WebGL, and JavaScript.',
      'Implemented GLSL shaders, particle systems, and animation effects for immersive experiences.',
      'Optimized rendering performance for smooth real-time graphics and responsiveness.',
      'Worked on modern 3D UI interactions and creative visual effects for browser-based applications.',
    ],
  },
  {
    company: 'CareerNaksha',
    role: 'Front-End Developer Intern',
    period: 'April 2023 - August 2023',
    url: 'https://careernaksha.com/',
    highlights: [
      'Developed responsive and user-friendly web interfaces using Angular, HTML, CSS, and JavaScript.',
      'Improved website performance and enhanced user experience through optimized UI components.',
      'Collaborated with the development team to build scalable front-end solutions.',
      'Awarded Intern of the Month for outstanding performance and contribution.',
    ],
  },
]

export const CHAPTERS = [
  { id: 'hero', shape: 'name', label: 'Intro', navLabel: 'Home', align: 'center' },
  { id: 'about', shape: 'code', label: '01 · About & Education', navLabel: 'About', align: 'left' },
  { id: 'tshirt', shape: 'tshirt', label: '02 · Project 01', navLabel: 'T-Shirt', align: 'right', project: PROJECTS.tshirt },
  { id: 'chair', shape: 'chair', label: '03 · Project 02', navLabel: 'Chair', align: 'left', project: PROJECTS.chair },
  { id: 'ballstack', shape: 'balls', label: '04 · Project 03', navLabel: 'Ball Stack', align: 'right', project: PROJECTS.ballstack },
  { id: 'fireworks', shape: 'fireworks', label: '05 · Project 04', navLabel: 'Fireworks', align: 'left', project: PROJECTS.fireworks },
  { id: 'experience', shape: 'layers', label: '06 · Experience', navLabel: 'Work', align: 'right' },
  { id: 'contact', shape: 'hi', label: '07 · Contact', navLabel: 'Contact', align: 'left' },
]
