AIM:Publishing this game
SANGAM --- The Lost Path
A small cooperative accessibility-focused adventure game. Two players
work together to deliver medicine to a village cut off by a landslide.

Core principle: Different perspectives. One shared goal.

SANGAM gives players complementary information: - Player A ---
Pathfinder: receives environmental audio clues about current
conditions. - Player B --- Map Reader: sees the 3D world and an
outdated village map, interprets a radio riddle and scouts paths. -
Together: they interpret clues, choose a route and deliver the
medicine before time runs out.

The aim is a reliable, deployable prototype---not a huge game.
Current prototype scope
One mission: The Lost Path
1. A radio message gives players a riddle.
2. Player B checks an outdated map and tries to identify the path
   mentioned.
3. If the riddle is understood, the team can avoid scouting one
   suspected dangerous path.
4. Otherwise, the team can scout all three paths, spending more time.
5. Player B scouts a path.
6. Player A receives an environmental sound clue such as flowing water,
   rock rumbling or bridge creaking.
7. Players communicate and choose a route.
8. They reach the village before the timer expires.
Audio clues are hints, not guaranteed answers. The game should not
display a direct safe/unsafe label after one sound.
Design principles
- Make the game playable and stable before adding visual effects.
- Keep the environment small, stylised and low-poly.
- Make the map useful but outdated; it must not reveal live hazards or
  future events.
- Make the radio riddle an advantage, never a blocker.
- Keep Player A and Player B equally important.
- Provide captions and text alternatives for audio information.
- If 3D is unreliable, use a simpler 2.5D/isometric scene. Preserve
  the interactive gameplay.
Technology direction
Suggested stack (adjust only when there is a clear reason):
- Next.js + TypeScript for the frontend and UI.
- Three.js / React Three Fiber for a small 3D scene.
- Web Audio API or Three.js audio for environmental sound.
- Optional FastAPI + WebSockets for two-player room synchronisation.
- Optional OpenVINO speech inference on a supported Intel Windows
  device.
The mission must still work without AI inference or a multiplayer
server. Keep a Local Demo Mode where one person can switch between
Player A and Player B.
Getting started
Prerequisites
- Node.js LTS
- npm
- Git
- Python 3.10+ only if the optional FastAPI backend is used
- A modern browser with WebGL support for the 3D scene
Frontend
git clone <YOUR_REPOSITORY_URL>
cd SANGAM
cd frontend
npm install
npm run dev
Open http://localhost:3000.

If the repository is organised differently, update the commands to match
the actual folder structure. Do not create a backend just for the sake
of having one; use it only if real-time multiplayer is implemented.
Optional backend
If the project includes a FastAPI WebSocket backend:
cd backend
python -m venv .venv
Windows PowerShell:
.venv\Scripts\Activate.ps1
Windows Command Prompt:
.venv\Scripts\activate
Install dependencies and start the server:
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
Use the actual backend entrypoint if it differs from main:app.
Suggested repository layout
SANGAM/
├── frontend/
│   ├── app/
│   ├── components/
│   │   ├── game/
│   │   ├── player-a/
│   │   ├── player-b/
│   │   └── ui/
│   ├── public/
│   │   ├── models/
│   │   ├── audio/
│   │   └── images/
│   └── lib/
├── backend/                 # Optional
│   ├── main.py
│   ├── rooms.py
│   └── requirements.txt
├── PRD.md
└── README.md
This is a suggested layout, not a requirement to create every folder
immediately.
Deployment
Frontend
1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Set the frontend root directory to frontend if using the suggested
   monorepo structure.
4. Add the production backend URL as an environment variable only if a
   backend is used.
5. Deploy and test the public URL.
Example environment variable:
NEXT_PUBLIC_API_URL=https://your-backend.example.com
Backend (optional)
Deploy the FastAPI service to a host that supports persistent WebSocket
connections. Configure: - HTTPS/WSS - CORS for the deployed frontend
domain - A production start command appropriate to the host -
Environment variables for allowed origins and configuration

Do not put private keys or server secrets in NEXT_PUBLIC_* variables.
Deployment reliability
- Test the production URL on the actual target laptop and browser.
- Test a fresh page load and a full mission restart.
- If the backend is unavailable, Local Demo Mode should still work.
- If WebGL or a 3D asset fails, show a simple fallback scene or
  2D/2.5D mode instead of a blank screen.
Git collaboration for 2--3 members
Keep branches simple:
main
└── dev
    ├── feature/environment
    ├── feature/player-audio
    └── feature/player-map
Suggested ownership: - Member 1: environment, movement, mission flow and
integration. - Member 2: Player A audio, sound clues and captions. -
Member 3 (if available): Player B map, radio riddle and scouting UI.

Create a feature branch, commit small changes and open a Pull Request
into dev. Test the integrated game before merging dev into main.

Useful commands:
git checkout dev
git pull origin dev
git checkout -b feature/player-audio

# after making changes
git add .
git commit -m "Add environmental audio clues"
git push -u origin feature/player-audio
Testing checklist
- [ ] App starts locally without errors.
- [ ] Landing page and mission load.
- [ ] Radio riddle appears before the junction.
- [ ] Player B can view and use the outdated map.
- [ ] Players can scout one, two or all three paths.
- [ ] Scouting triggers the correct audio clue for Player A.
- [ ] Audio clues do not directly reveal a guaranteed safe path.
- [ ] Timer decreases correctly when scouting.
- [ ] Players can choose a route and complete the mission.
- [ ] Success, failure and restart states work.
- [ ] Captions/text alternatives are available.
- [ ] Local Demo Mode works without the backend.
- [ ] Production deployment works on the target Intel-powered Windows
  laptop.
Project files
- [prd.md](prd.md) --- requirements, gameplay, roles, technical
  scope and acceptance criteria.
Important
Do not add more levels, complex animations, advanced physics or AI
features until the complete core mission works from start to finish.

A small game that works smoothly is better than an ambitious game that
crashes.
