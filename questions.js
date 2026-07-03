const defaultQuizzes = [
  {
    id: "web_dev",
    title: "Web Development Elite",
    description: "Test your skills in HTML5, CSS3, JavaScript, and modern web architectures.",
    category: "Technology",
    icon: "💻",
    questions: [
      {
        id: "wd_q1",
        type: "single",
        questionText: "Which of the following is NOT a valid CSS display property value?",
        options: ["block", "inline-flex", "grid", "float"],
        correctAnswer: "float",
        explanation: "'float' is a separate CSS positioning property, whereas block, inline-flex, and grid are valid values for the 'display' property."
      },
      {
        id: "wd_q2",
        type: "multi",
        questionText: "Select all JavaScript array methods that mutate (modify) the original array:",
        options: ["push()", "map()", "splice()", "concat()", "reverse()"],
        correctAnswer: ["push()", "splice()", "reverse()"],
        explanation: "push(), splice(), and reverse() modify the array in-place. map() and concat() return a new array, leaving the original unchanged."
      },
      {
        id: "wd_q3",
        type: "blank",
        questionText: "What is the name of the lightweight data-interchange format that uses key-value pairs and is easily readable by humans and machines? (Enter its acronym, e.g. HTML)",
        correctAnswer: "JSON",
        explanation: "JSON stands for JavaScript Object Notation. It is a lightweight data-interchange format widely used on the web."
      },
      {
        id: "wd_q4",
        type: "boolean",
        questionText: "Is JavaScript single-threaded, executing instructions one at a time on the main execution thread?",
        options: ["True", "False"],
        correctAnswer: "True",
        explanation: "Yes, JavaScript is single-threaded, meaning it has one call stack and executes one piece of code at a time. Asynchronous actions are handled by the browser's Web APIs and the event loop."
      },
      {
        id: "wd_q5",
        type: "single",
        questionText: "What does the HTTP 403 status code represent?",
        options: ["Bad Request", "Unauthorized", "Forbidden", "Not Found"],
        correctAnswer: "Forbidden",
        explanation: "HTTP 403 Forbidden means the server understands the request but refuses to authorize it (often due to insufficient permissions)."
      }
    ]
  },
  {
    id: "space_science",
    title: "Space & Science Quest",
    description: "Journey through the cosmos, quantum physics, and natural wonders of the universe.",
    category: "Science",
    icon: "🚀",
    questions: [
      {
        id: "sc_q1",
        type: "single",
        questionText: "Which planet in our solar system has the most moons as of 2024?",
        options: ["Jupiter", "Saturn", "Uranus", "Neptune"],
        correctAnswer: "Saturn",
        explanation: "Saturn holds the record with over 140 confirmed moons, surpassing Jupiter's moon count."
      },
      {
        id: "sc_q2",
        type: "multi",
        questionText: "Select all the elements that are noble gases:",
        options: ["Helium", "Nitrogen", "Argon", "Oxygen", "Neon"],
        correctAnswer: ["Helium", "Argon", "Neon"],
        explanation: "Helium, Argon, and Neon belong to Group 18 of the periodic table, known as noble gases. Nitrogen and Oxygen are diatomic non-metals."
      },
      {
        id: "sc_q3",
        type: "blank",
        questionText: "What is the common name for the solid state of carbon dioxide (CO2)?",
        correctAnswer: "Dry Ice",
        explanation: "Solid carbon dioxide is commonly referred to as 'dry ice'. It sublimates directly from solid to gas at room temperature."
      },
      {
        id: "sc_q4",
        type: "boolean",
        questionText: "Sound waves travel faster in water than they do in air.",
        options: ["True", "False"],
        correctAnswer: "True",
        explanation: "Sound travels faster in denser media. Since water molecules are much closer together than air molecules, vibrations travel faster (about 4.3 times faster)."
      },
      {
        id: "sc_q5",
        type: "single",
        questionText: "What is the approximate speed of light in a vacuum?",
        options: ["150,000 km/s", "300,000 km/s", "450,000 km/s", "600,000 km/s"],
        correctAnswer: "300,000 km/s",
        explanation: "The speed of light in vacuum is approximately 299,792 kilometers per second, commonly rounded to 300,000 km/s (or 3x10^8 m/s)."
      }
    ]
  },
  {
    id: "history_geo",
    title: "World Chronicles",
    description: "Explore the events, civilizations, and geographical wonders that shape our planet.",
    category: "History & Geography",
    icon: "🌍",
    questions: [
      {
        id: "hg_q1",
        type: "single",
        questionText: "Which is the smallest independent country in the world by land area?",
        options: ["Monaco", "San Marino", "Liechtenstein", "Vatican City"],
        correctAnswer: "Vatican City",
        explanation: "Vatican City is the smallest country in the world, covering an area of just 0.49 square kilometers (about 121 acres)."
      },
      {
        id: "hg_q2",
        type: "multi",
        questionText: "Select all countries that share a land border with Spain:",
        options: ["France", "Italy", "Portugal", "Andorra", "Morocco"],
        correctAnswer: ["France", "Portugal", "Andorra", "Morocco"],
        explanation: "Spain borders France, Andorra, and Portugal. It also borders Morocco via its autonomous cities Ceuta and Melilla in North Africa. It does not border Italy."
      },
      {
        id: "hg_q3",
        type: "blank",
        questionText: "Which empire built the ancient city of Machu Picchu in Peru?",
        correctAnswer: "Inca",
        explanation: "Machu Picchu is a 15th-century Inca citadel located in the Eastern Cordillera of southern Peru."
      },
      {
        id: "hg_q4",
        type: "boolean",
        questionText: "The Great Wall of China is a single continuous wall built during a single dynasty.",
        options: ["True", "False"],
        correctAnswer: "False",
        explanation: "The Great Wall is actually a series of fortifications, walls, and trenches built across different dynasties (primarily Qin, Han, and Ming) to defend against northern invaders."
      },
      {
        id: "hg_q5",
        type: "single",
        questionText: "Which river is the longest in the world?",
        options: ["Amazon River", "Nile River", "Yangtze River", "Mississippi River"],
        correctAnswer: "Nile River",
        explanation: "The Nile River is traditionally considered the longest river in the world, stretching approximately 6,650 kilometers (4,130 miles), though scientific debates occasionally argue for the Amazon."
      }
    ]
  }
];

if (typeof module !== 'undefined' && module.exports) {
  module.exports = defaultQuizzes;
}
