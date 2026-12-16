export interface Entry {
  title: string;
  /** Employer, client, school or team */
  org?: string;
  period?: string;
  status?: 'Live' | 'In progress';
  points: string[];
  tags?: string[];
  link?: string;
}

export interface Role {
  title: string;
  org: string;
  period: string;
}

/** One part of a planet. Each section is a tab in the info panel. */
export interface Section {
  label: string;
  /** Job the entries below belong to, shown once above them */
  role?: Role;
  entries?: Entry[];
  skillGroups?: { name: string; items: string[] }[];
  links?: { kind: 'email' | 'phone' | 'linkedin' | 'github' | 'cv'; label: string; href: string }[];
}

export interface Gate {
  modelPath: string;
  /** Model axis the doorway faces */
  front: 'x' | 'z';
  /** Doorway centre height and swirl depth along the front axis, in model units */
  doorY: number;
  doorDepth: number;
}

export interface PlanetData {
  id: string;
  name: string;
  tagline: string;
  position: [number, number, number];
  color: string;
  modelPath: string;
  gate: Gate;
  sections: Section[];
}

/** Distance from the Home planet to every other planet. */
const ORBIT_RADIUS = 92;
const ORBIT_SLOTS = 7;

/** Slots run clockwise from just right of the ship's starting direction (-Z). */
/** A little height for each slot, so the planets do not sit on one invisible shelf */
const HEIGHTS = [4, -5, 6, -3, 5, -6, 2];

const orbit = (slot: number): [number, number, number] => {
  const angle = ((slot + 0.5) / ORBIT_SLOTS) * Math.PI * 2;
  return [Math.sin(angle) * ORBIT_RADIUS, HEIGHTS[slot], -Math.cos(angle) * ORBIT_RADIUS];
};

/** Replace the PDF and its picture together in public/cv when the CV changes */
export const cvs = [
  { lang: 'en', label: 'English', pdf: '/cv/Vishwa_Patel_CV_EN.pdf', image: '/cv/cv-en.webp', width: 1445, height: 1870 },
  { lang: 'fr', label: 'Français', pdf: '/cv/Vishwa_Patel_CV_FR.pdf', image: '/cv/cv-fr.webp', width: 1445, height: 1870 }
];

const ELAUNCH: Role = {
  title: 'Junior AI Engineer',
  org: 'Elaunch Solutions, Surat, India',
  period: 'Feb 2025 - Apr 2026'
};

export const planets: PlanetData[] = [
  {
    id: 'home',
    name: 'Home Planet',
    tagline: 'Vishwa Patel, AI and Robotics Engineer based in Évry, Île-de-France.',
    position: [0, 0, 0],
    color: '#00f2ff',
    modelPath: '/elements/water.glb',
    gate: { modelPath: '/elements/water gate.glb', front: 'z', doorY: 0.02, doorDepth: -0.2 },
    sections: [
      {
        label: 'About',
        entries: [
          {
            title: 'AI engineer moving into robotics',
            points: [
              'Over a year of professional experience and three AI/ML internships, building LLM agents, computer vision applications and machine learning systems.',
              'Now an M2 student in Mechatronics, Machine Vision and Artificial Intelligence at Université Paris-Saclay.'
            ]
          },
          {
            title: 'Open to a 6-month internship',
            period: 'From February 2027',
            points: [
              'Looking for an end-of-studies internship at the intersection of AI and robotics, with the aim of continuing in a full-time role.'
            ]
          }
        ]
      },
      {
        label: 'Skills',
        skillGroups: [
          { name: 'Languages', items: ['Python', 'Java', 'C++', 'SQL', 'MATLAB'] },
          { name: 'Machine learning', items: ['PyTorch', 'TensorFlow', 'Keras', 'Scikit-learn', 'XGBoost', 'Reinforcement Learning', 'Knowledge Distillation', 'Model Pruning', 'Diffusion'] },
          { name: 'Computer vision', items: ['OpenCV', 'Vision Transformers', 'VLM', 'PaddleOCR', 'Facial Recognition'] },
          { name: 'LLMs and NLP', items: ['LangChain', 'LangGraph', 'RAG', 'Fine-tuning', 'Hugging Face'] },
          { name: 'Robotics', items: ['ROS 2', 'Robotic Simulation', 'Motion Control', 'Voice-based HRI'] },
          { name: 'Backend and MLOps', items: ['FastAPI', 'Flask', 'MongoDB', 'MySQL', 'Docker', 'Kubernetes', 'MLflow', 'AWS', 'Azure', 'CI/CD', 'Linux', 'Git'] }
        ]
      },
      {
        label: 'Languages',
        entries: [
          { title: 'English', points: ['Fluent'] },
          { title: 'French', points: ['B1, learning'] }
        ]
      }
    ]
  },
  {
    id: 'robotics',
    name: 'Robotics Lab',
    tagline: 'What I am building right now, where AI meets hardware.',
    position: orbit(0),
    color: '#ff7a3c',
    modelPath: '/elements/fire.glb',
    gate: { modelPath: '/elements/fire gate.glb', front: 'x', doorY: 0.03, doorDepth: 0.06 },
    sections: [
      {
        label: 'Snake Robot',
        entries: [
          {
            title: 'Adaptive Intelligent Snake Robot',
            org: 'Université Paris-Saclay, team of 4',
            status: 'In progress',
            points: [
              'Autonomous navigation and traversal of confined spaces and rubble.',
              'I am in charge of the software: real-time camera-based vision for decision-making, navigation and motion control.',
              'Goal: adaptive multi-gait locomotion, validated through modelling, simulation and a prototype.'
            ],
            tags: ['Computer Vision', 'Motion Control', 'Simulation', 'Navigation']
          }
        ]
      },
      {
        label: 'SIGNMATE',
        entries: [
          {
            title: 'SIGNMATE: Humanoid Assistance Robot',
            org: 'Individual project, in simulation',
            status: 'In progress',
            points: [
              'Combines computer vision, gesture and behaviour recognition with agentic AI, voice commands and voice responses.',
              "Goal: a system that learns people's habits and needs to assist them in a personalised way."
            ],
            tags: ['Gesture Recognition', 'Agentic AI', 'Voice', 'Humanoid']
          }
        ]
      }
    ]
  },
  {
    id: 'experience',
    name: 'Work Experience',
    tagline: 'Professional roles and the systems I delivered in them.',
    position: orbit(1),
    color: '#7000ff',
    modelPath: '/elements/metallic.glb',
    gate: { modelPath: '/elements/metallic gate.glb', front: 'x', doorY: 0, doorDepth: -0.06 },
    sections: [
      {
        label: 'AI Agents',
        role: ELAUNCH,
        entries: [
          {
            title: 'Multi-agent customer support chatbot',
            points: [
              'RAG over PDFs, text-to-SQL, English and Turkish conversations, and human escalation.',
              'Protected against prompt injection and data leakage.',
              'Cut the support workload by half.'
            ],
            tags: ['LangChain', 'LangGraph', 'Pydantic', 'RAG']
          },
          {
            title: 'Agentic trading bot for Solana',
            points: ['Led development of an LLM agent working on real-time market data.'],
            tags: ['LLM Agents', 'Real-time Data']
          }
        ]
      },
      {
        label: 'ML & Vision',
        role: ELAUNCH,
        entries: [
          {
            title: 'Player churn prediction',
            points: [
              'XGBoost model reaching AUC 0.96 and F1 0.96.',
              'KMeans player segmentation and graph-based detection of suspicious sessions.'
            ],
            tags: ['XGBoost', 'KMeans', 'Graph Analysis']
          },
          {
            title: 'Cryptocurrency price prediction',
            points: ['Compared GRU, LSTM and CNN models.'],
            tags: ['TensorFlow', 'Keras', 'Time Series']
          },
          {
            title: 'Turkish ID document verification',
            points: ['OCR verification deployed in the backend through REST APIs.'],
            tags: ['PaddleOCR', 'REST API']
          },
          {
            title: 'Facial matching',
            points: ['Improved the accuracy of an image recognition pipeline that matches faces across large datasets.'],
            tags: ['Computer Vision', 'Facial Recognition']
          }
        ]
      },
      {
        label: 'NLP',
        role: ELAUNCH,
        entries: [
          {
            title: 'Chat reply recommendation',
            points: ['Suggested replies using semantic similarity and a LoRA fine-tuned BERT model.'],
            tags: ['BERT', 'LoRA', 'NLP']
          },
          {
            title: 'English and Dari translator',
            points: ['MVP for two-way speech and text translation.'],
            tags: ['Speech', 'Translation']
          }
        ]
      },
      {
        label: 'Freelance',
        entries: [
          {
            title: 'AI/ML Developer',
            org: 'Mindlytic AI, Surat (remote)',
            period: 'May 2026 - Jun 2026',
            points: [
              'Designed a conversational AI agent and a Telegram bot for social media analytics across Facebook, YouTube and Snapchat.',
              'Added natural-language database querying and automated visual reports.'
            ],
            tags: ['LangChain', 'LangGraph', 'Text-to-SQL', 'Telegram']
          }
        ]
      }
    ]
  },
  {
    id: 'projects',
    name: 'Independent Projects',
    tagline: 'Products and client work built outside my day job.',
    position: orbit(2),
    color: '#00ffaa',
    modelPath: '/elements/air.glb',
    gate: { modelPath: '/elements/air gate.glb', front: 'x', doorY: 0.065, doorDepth: 0.07 },
    sections: [
      {
        label: 'Text Centre',
        entries: [
          {
            title: 'Text Centre',
            org: 'Full-stack NLP web app',
            status: 'Live',
            points: ['One workspace for everyday text tasks, from word counting to AI-powered grammar correction.'],
            tags: ['NLP', 'GenAI', 'Full-stack'],
            link: 'https://text-centre.vercel.app/'
          }
        ]
      },
      {
        label: 'Tiash Jewels',
        entries: [
          {
            title: 'Jewellery image and video generation',
            org: 'Client project for Tiash Jewels',
            points: ['Generated high-fidelity product images and promotional videos for social media.'],
            tags: ['GenAI', 'Image Generation', 'Video Generation'],
            link: 'https://www.instagram.com/tiash.jewels'
          }
        ]
      }
    ]
  },
  {
    id: 'contact',
    name: 'Contact & Beyond Work',
    tagline: 'Get in touch, or see what I do away from the keyboard.',
    position: orbit(3),
    color: '#ffcc66',
    modelPath: '/elements/dessert.glb',
    gate: { modelPath: '/elements/dessert gate.glb', front: 'x', doorY: 0.06, doorDepth: -0.13 },
    sections: [
      {
        label: 'Contact',
        links: [
          { kind: 'email', label: 'vishva3254@gmail.com', href: 'mailto:vishva3254@gmail.com' },
          { kind: 'phone', label: '+33 7 67 05 02 44', href: 'tel:+33767050244' },
          { kind: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/vishwa-patel-75a105288' },
          { kind: 'github', label: 'GitHub', href: 'https://github.com/Vishva3254' }
        ]
      },
      {
        label: 'CV',
        links: cvs.map(({ label, pdf }) => ({ kind: 'cv' as const, label: `Download CV (${label})`, href: pdf }))
      },
      {
        label: 'Sport',
        entries: [
          {
            title: 'National-level athlete',
            org: 'Kho-Kho and Athletics',
            points: ['Played at four Nationals and captained the team twice.']
          }
        ]
      },
      {
        label: 'Leadership',
        entries: [
          { title: 'Team Leader, Women Startup Meet', points: ['Led the team that pitched a startup idea selected for incubation.'] },
          { title: 'NSS Volunteer and Student Coordinator', points: ['Managed student teams and organised social outreach programmes.'] },
          { title: 'SVEEP Campus Ambassador', points: ['Promoted voter awareness among students.'] },
          { title: 'NCC Cadet', points: ['Trained in leadership, discipline and teamwork.'] }
        ]
      }
    ]
  },
  {
    id: 'internships',
    name: 'Internships',
    tagline: 'Three AI/ML internships that took me from speech data to LLM products.',
    position: orbit(4),
    color: '#ff0066',
    modelPath: '/elements/wooden.glb',
    gate: { modelPath: '/elements/wooden gate.glb', front: 'x', doorY: 0, doorDepth: 0.04 },
    sections: [
      {
        label: 'Wellorgs',
        entries: [
          {
            title: 'StudyBot, an IELTS and exam assistant',
            org: 'AI/ML Intern, Wellorgs AI (remote)',
            period: 'Nov 2024 - Jan 2025',
            points: [
              'Automated question-and-answer generation, LLM-based answer scoring and personalised feedback.',
              'Built the FastAPI and Flask APIs with MongoDB and Firebase.'
            ],
            tags: ['LLM', 'FastAPI', 'Flask', 'MongoDB', 'Firebase']
          }
        ]
      },
      {
        label: 'Tntra',
        entries: [
          {
            title: 'Shruti AI, a business intelligence assistant',
            org: 'AI/ML Intern, Tntra Innovation, Vadodara',
            period: 'May 2024 - Aug 2024',
            points: [
              'Core team member on an LLM-based assistant.',
              'Worked on RAG pipelines, semantic search and feature engineering in an Agile team.'
            ],
            tags: ['RAG', 'Semantic Search', 'Git', 'Jira']
          }
        ]
      },
      {
        label: 'Pinnacle',
        entries: [
          {
            title: 'SuperBot, a speech recognition product',
            org: 'ASR Vetting Intern, Pinnacle Works (remote)',
            period: 'Jun 2023 - Jul 2023',
            points: [
              'Validated and corrected audio-to-text transcripts.',
              'Handled quality control and curation of NLP datasets.'
            ],
            tags: ['ASR', 'Data Curation', 'NLP']
          }
        ]
      }
    ]
  },
  {
    id: 'education',
    name: 'Education & Certifications',
    tagline: 'Degrees, certifications and scholarships.',
    position: orbit(5),
    color: '#4ade80',
    modelPath: '/elements/nature forest.glb',
    gate: { modelPath: '/elements/forest gate.glb', front: 'x', doorY: -0.03, doorDepth: 0.12 },
    sections: [
      {
        label: 'Degrees',
        entries: [
          {
            title: 'M2 Mechatronics, Machine Vision and Artificial Intelligence',
            org: 'Université Paris-Saclay, Évry',
            period: 'Sep 2026 - Present',
            points: []
          },
          {
            title: 'B.Tech Computer Science and Engineering (Artificial Intelligence)',
            org: 'Parul University, Vadodara, India',
            period: '2021 - 2025',
            points: ['CGPA 7.97']
          }
        ]
      },
      {
        label: 'Certifications',
        entries: [
          { title: 'Future AWS AI Scientist', org: 'Nanodegree program 2025', points: [] },
          { title: 'Oracle Certified Professional, Java SE 11 Developer', org: '1Z0-819', points: [] },
          { title: 'Oracle Certified Foundations Associate, Java SE 8', org: '1Z0-811', points: [] },
          { title: 'Oracle Machine Learning using Autonomous Database 2024', org: '1Z0-1096-24', points: [] },
          { title: 'Oracle Cloud Visual Builder Studio 2023 Application Associate', org: '1Z0-1097-23', points: [] },
          { title: 'Oracle Database SQL Specialist', org: '1Z0-914', points: [] },
          { title: 'Oracle Database Program with PL/SQL Specialist', org: '1Z0-913', points: [] }
        ]
      },
      {
        label: 'Scholarships',
        entries: [
          { title: 'AM/NS Beti Padhao Scholarship', org: 'ArcelorMittal Nippon Steel', period: '2022 - 2025', points: ['Awarded in 2022-23 and renewed for the next two years.'] },
          { title: 'Aatmanirbhar Scholarship', org: 'TSS Sameer', period: '2022 - 2023', points: [] }
        ]
      }
    ]
  },
  {
    id: 'research',
    name: 'Research',
    tagline: 'Published work and ongoing research.',
    position: orbit(6),
    color: '#cfe8ff',
    modelPath: '/elements/snow.glb',
    gate: { modelPath: '/elements/snow gate.glb', front: 'x', doorY: 0.16, doorDepth: 0.04 },
    sections: [
      {
        label: 'IEEE Paper',
        entries: [
          {
            title: 'Predict Student Learning Using a Virtual Educational Game',
            org: 'IEEE EDUCON 2025, accepted after peer review, 4 authors',
            points: [
              'Applied six models, including KNN, Random Forest, MLP, CNN and LSTM, to gameplay click data.',
              'The best model, an MLP, reached F1 0.83 and accuracy 0.74.',
              'Proposed uses in personalised learning and adaptive educational tools.'
            ],
            tags: ['MLP', 'CNN', 'LSTM', 'Random Forest', 'Education']
          }
        ]
      },
      {
        label: 'Efficient ViTs',
        entries: [
          {
            title: 'Efficient Vision Transformers for Medical Imaging',
            org: 'Individual research',
            status: 'In progress',
            points: [
              'Structured pruning and knowledge distillation of a pretrained ViT, guided by KL divergence.',
              "Goal: a compact student model that keeps the teacher's knowledge at a much lower computational cost, deployable in a robot."
            ],
            tags: ['Vision Transformers', 'Pruning', 'Distillation', 'Medical Imaging']
          }
        ]
      }
    ]
  }
];
