import React from "react";

/**
 * Cohesive, naturally proportioned 3D-shaded character that paces
 * right-to-left and left-to-right while thinking with hand on chin,
 * with a sculpted 3D '?' floating above (never mirrored).
 */
const FaqThinkingWalker = () => {
  return (
    <div
      className="relative flex flex-col items-center justify-center pt-1 pb-1 select-none overflow-hidden"
      aria-hidden="true"
    >
      <div className="relative flex h-[250px] w-full max-w-[280px] items-end justify-center">
        {/* Studio floor horizon */}
        <div className="pointer-events-none absolute inset-x-4 bottom-3 h-px bg-gradient-to-r from-transparent via-[#cfe0c8] to-transparent" />

        {/* Pacing container (right -> left -> right) */}
        <div className="faq-walker-pace relative flex flex-col items-center">
          {/* Floating 3D '?' + Thought Spheres (always upright, never mirrored) */}
          <div className="faq-walker-q relative z-10 -mb-2 flex flex-col items-center">
            <svg
              width="38"
              height="44"
              viewBox="0 0 42 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="drop-shadow-[0_8px_12px_rgba(63,106,44,0.25)]"
            >
              <defs>
                <linearGradient id="q3dFront" x1="15%" y1="0%" x2="85%" y2="100%">
                  <stop offset="0%" stopColor="#8FD073" />
                  <stop offset="50%" stopColor="#5D9A43" />
                  <stop offset="100%" stopColor="#3F6D2B" />
                </linearGradient>
                <linearGradient id="q3dSide" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#386226" />
                  <stop offset="100%" stopColor="#264519" />
                </linearGradient>
              </defs>
              <g transform="translate(2.2, 2.2)">
                <path
                  d="M12.5 14.5C12.5 9.8 16.3 6.5 21.3 6.5C26.4 6.5 29.8 9.6 29.8 13.8C29.8 17.1 27.9 19.2 24.9 21.1C22.6 22.5 21.9 23.8 21.9 26.2V27.2H16.9V25.7C16.9 22.1 18.2 19.9 21.1 18.1C23.5 16.6 24.5 15.5 24.5 13.8C24.5 11.9 23.1 10.8 21.2 10.8C19.1 10.8 17.7 12.1 17.6 14.5H12.5Z"
                  fill="url(#q3dSide)"
                />
                <circle cx="19.5" cy="34.5" r="3.4" fill="url(#q3dSide)" />
              </g>
              <path
                d="M12.5 14.5C12.5 9.8 16.3 6.5 21.3 6.5C26.4 6.5 29.8 9.6 29.8 13.8C29.8 17.1 27.9 19.2 24.9 21.1C22.6 22.5 21.9 23.8 21.9 26.2V27.2H16.9V25.7C16.9 22.1 18.2 19.9 21.1 18.1C23.5 16.6 24.5 15.5 24.5 13.8C24.5 11.9 23.1 10.8 21.2 10.8C19.1 10.8 17.7 12.1 17.6 14.5H12.5Z"
                fill="url(#q3dFront)"
              />
              <circle cx="19.5" cy="34.5" r="3.4" fill="url(#q3dFront)" />
              <path
                d="M15.2 11.6C16.5 9.4 18.7 8.2 21.4 8.2C24.1 8.2 26.1 9.3 27.1 11.1"
                stroke="#B9E7A4"
                strokeWidth="1.2"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>
            <div className="-mt-1 flex items-center gap-1.5 pl-5">
              <span className="h-2 w-2 rounded-full bg-gradient-to-br from-[#9ad182] to-[#4e8137]" />
              <span className="-mt-1.5 h-1.5 w-1.5 rounded-full bg-gradient-to-br from-[#b0dc9c] to-[#639c4a]" />
            </div>
          </div>

          {/* Walking + Thinking Human (3/4 profile facing left, flips on turn) */}
          <div className="faq-walker-face">
            <div className="faq-walker-bob">
              <svg
                width="138"
                height="194"
                viewBox="0 0 180 250"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="overflow-visible"
              >
                <defs>
                  <linearGradient id="hSkin" x1="20%" y1="10%" x2="85%" y2="95%">
                    <stop offset="0%" stopColor="#FAD6BC" />
                    <stop offset="55%" stopColor="#EBB48F" />
                    <stop offset="100%" stopColor="#CE8D67" />
                  </linearGradient>

                  <linearGradient id="hSkinShadow" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#DDA079" />
                    <stop offset="100%" stopColor="#B87651" />
                  </linearGradient>

                  <linearGradient id="hHair" x1="15%" y1="0%" x2="85%" y2="100%">
                    <stop offset="0%" stopColor="#583C2B" />
                    <stop offset="55%" stopColor="#3B2519" />
                    <stop offset="100%" stopColor="#23140C" />
                  </linearGradient>

                  <linearGradient id="hSweater" x1="15%" y1="0%" x2="88%" y2="95%">
                    <stop offset="0%" stopColor="#FFFFFF" />
                    <stop offset="50%" stopColor="#EFECE3" />
                    <stop offset="100%" stopColor="#D3CEC1" />
                  </linearGradient>

                  <linearGradient id="hSweaterShade" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#E6E2D7" />
                    <stop offset="100%" stopColor="#C1BCB0" />
                  </linearGradient>

                  <linearGradient id="hGreen" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#639D4B" />
                    <stop offset="100%" stopColor="#3E6B2B" />
                  </linearGradient>

                  <linearGradient id="hPantsFront" x1="15%" y1="0%" x2="85%" y2="100%">
                    <stop offset="0%" stopColor="#727F92" />
                    <stop offset="55%" stopColor="#566274" />
                    <stop offset="100%" stopColor="#3D4756" />
                  </linearGradient>

                  <linearGradient id="hPantsBack" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#586475" />
                    <stop offset="100%" stopColor="#343D4B" />
                  </linearGradient>

                  <linearGradient id="hShoe" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FAF9F5" />
                    <stop offset="100%" stopColor="#D1CDC0" />
                  </linearGradient>
                </defs>

                {/* BACK LEG (continuous trouser + shoe, natural stride) */}
                <g className="faq-walker-leg-b">
                  <path
                    d="M90 132 C96 132, 102 135, 103 145 L105 182 L104 222 C104 224, 94 224, 93 222 L91 182 L88 144 Z"
                    fill="url(#hPantsBack)"
                  />
                  {/* Back Sneaker */}
                  <path
                    d="M82 226 C83 221, 91 219, 99 219 C104 219, 106 222, 106 227 L106 230 C106 231, 104 232, 101 232 L84 232 C81 232, 80 229, 82 226 Z"
                    fill="#DCD9CE"
                  />
                  <path
                    d="M81 229.5 L106 229.5 C106 231.5, 104.5 233, 102 233 L83.5 233 C81.5 233, 80.5 231.5, 81 229.5 Z"
                    fill="#7C8594"
                  />
                </g>

                {/* FRONT LEG (continuous trouser + sneaker) */}
                <g className="faq-walker-leg-a">
                  <path
                    d="M78 132 C86 132, 93 135, 94 145 L93 182 L91 223 C91 225, 80 225, 79 223 L78 182 L75 144 Z"
                    fill="url(#hPantsFront)"
                  />
                  {/* Subtle trouser crease */}
                  <path
                    d="M83 144 Q85 166 84 186"
                    stroke="#8B98AB"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                    opacity="0.35"
                  />
                  {/* Front Sneaker */}
                  <path
                    d="M66 227 C67 221, 76 219, 85 219 C90 219, 92 222, 92 227 L92 230 C92 231.5, 90 232.5, 87 232.5 L69 232.5 C66 232.5, 65 229.5, 66 227 Z"
                    fill="url(#hShoe)"
                  />
                  <path
                    d="M73 224.5 L81 224.5"
                    stroke="#487833"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M65.5 230 L92 230 C92 232, 90.5 233.5, 88 233.5 L68 233.5 C66 233.5, 65 232, 65.5 230 Z"
                    fill="#959EAD"
                  />
                </g>

                {/* TAILORED TORSO (one continuous sweater silhouette) */}
                <path
                  d="M72 80 C74 72, 82 69, 90 69 C99 69, 106 73, 108 82 L106 132 C106 135, 102 137, 97 137 L79 137 C74 137, 71 134, 71 130 Z"
                  fill="url(#hSweater)"
                />
                {/* Crisp Sweater Hem Band */}
                <path
                  d="M71 129 L106 129 L106 133 C106 135.5, 102 137, 97 137 L79 137 C74 137, 71 134.5, 71 132 Z"
                  fill="url(#hGreen)"
                />
                {/* Crew Neck Collar */}
                <path
                  d="M80 70 Q88 77 97 71"
                  stroke="url(#hGreen)"
                  strokeWidth="3.8"
                  strokeLinecap="round"
                  fill="none"
                />

                {/* BACK/SUPPORTING ARM (bent naturally across waist) */}
                <path
                  d="M103 82 C108 93, 106 107, 96 110 L79 109"
                  stroke="url(#hSweaterShade)"
                  strokeWidth="11.5"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M77 107 C73 107, 71 110, 74 112 C76 113.5, 80 112, 80 109.5 Z"
                  fill="url(#hSkin)"
                />

                {/* THINKING ARM (elbow resting, hand & fingers on chin) */}
                <path
                  d="M75 82 C66 95, 68 106, 76 103 C81 100, 82 86, 82 72"
                  stroke="url(#hSweater)"
                  strokeWidth="11"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  fill="none"
                />
                {/* Subtle green cuff */}
                <path
                  d="M77.5 76 L86.5 76"
                  stroke="#487833"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                {/* Hand & fingers resting on chin */}
                <path
                  d="M79 74 C78 69, 80.5 65, 83 66 C85 67, 85 72, 83 75 Z"
                  fill="url(#hSkin)"
                />
                <path
                  d="M82.5 68 C84 65.5, 86.5 66, 86.5 68.5 C86.5 70.5, 84 72, 82.5 72 Z"
                  fill="url(#hSkinShadow)"
                />

                {/* HEAD & NECK (natural 3/4 adult human profile) */}
                <g className="faq-walker-head">
                  {/* Neck */}
                  <path
                    d="M84 59 L95 59 L95 71 Q89 74 84 71 Z"
                    fill="url(#hSkinShadow)"
                  />

                  {/* Sculpted 3/4 Human Head with Jawline & Chin */}
                  <path
                    d="M73 41 C73 29, 82 23, 92 24 C102 25, 106 34, 105 45 C104 54, 97 63, 86 64 C78 64, 73 57, 73 49 Z"
                    fill="url(#hSkin)"
                  />

                  {/* Nose Profile */}
                  <path
                    d="M74 43 Q70 47 74 50"
                    stroke="#C98A65"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    fill="none"
                  />

                  {/* Ear */}
                  <ellipse cx="101.5" cy="46" rx="3.2" ry="4.8" fill="#E3AA83" />
                  <path
                    d="M101 44 Q102.5 46 101 48"
                    stroke="#B87A55"
                    strokeWidth="1"
                    strokeLinecap="round"
                  />

                  {/* Natural Layered Hair (frames crown & back cleanly) */}
                  <path
                    d="M72 39 C71 26, 81 19, 94 20 C104 21, 109 30, 107 42 C106 46, 104 47, 102 44 C101 37, 98 33, 91 33 C84 33, 77 35, 72 39 Z"
                    fill="url(#hHair)"
                  />
                  {/* Hair top highlight */}
                  <path
                    d="M78 25 C86 21, 96 22, 101 27"
                    stroke="#7E5942"
                    strokeWidth="2"
                    strokeLinecap="round"
                    opacity="0.55"
                  />

                  {/* Expressive Eyes & Brows */}
                  <ellipse cx="79" cy="42.5" rx="1.7" ry="2.1" fill="#231712" />
                  <ellipse cx="88.5" cy="43" rx="1.8" ry="2.1" fill="#231712" />
                  <circle cx="78.5" cy="41.8" r="0.6" fill="#FFFFFF" />
                  <circle cx="88" cy="42.3" r="0.6" fill="#FFFFFF" />

                  <path
                    d="M76 38.5 Q79 37 81.5 38.2"
                    stroke="#3B2519"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M86 39 Q89 38.2 91.5 39.5"
                    stroke="#3B2519"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />

                  {/* Thoughtful Mouth */}
                  <path
                    d="M79 54.5 Q82 55.8 85 54"
                    stroke="#9F6447"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
            </div>
          </div>
        </div>

        {/* Dynamic ground shadow */}
        <div className="faq-walker-pace pointer-events-none absolute bottom-2">
          <div className="faq-walker-shadow h-3 w-20 rounded-full bg-[#3f6a2c]/25 blur-[4px]" />
        </div>
      </div>
    </div>
  );
};

export default FaqThinkingWalker;
