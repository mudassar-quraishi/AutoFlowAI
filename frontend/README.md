# AutoFlowAI Frontend

Frontend for the AutoFlowAI orchestration platform.

## Stack

- React + Vite
- Tailwind CSS utilities + custom CSS theme
- Framer Motion animations
- Axios API client

## Local Setup

1. Install dependencies:

```bash
npm install
```

2. Create a local env file:

```bash
cp .env.example .env.local
```

3. Set API base URL in `.env.local`:

```env
VITE_API_BASE_URL=http://localhost:8000
```

4. Run dev server:

```bash
npm run dev
```

Default frontend URL: `http://localhost:5173`

## Scripts

- `npm run dev`: start dev server
- `npm run build`: build production assets
- `npm run preview`: preview production build
- `npm run lint`: run ESLint

## Environment Variables

- `VITE_API_BASE_URL`: backend API base URL
	- Example local: `http://localhost:8000`
	- Example production: `https://api.your-domain.com`

## UI Notes

- Global theme, glow effects, and animation utilities are in `src/index.css`.
- Dashboards are in:
	- `src/pages/AdminDashboard.jsx`
	- `src/pages/EmployeeDashboard.jsx`
- Reusable UX components are in `src/components`:
	- `ToastProvider.jsx`
	- `SkeletonBlocks.jsx`
	- `EmptyState.jsx`

## Build and Backend Integration

The backend serves the built frontend from `frontend/dist`.

```bash
npm run build
```

Then run backend (from repository root) so FastAPI can serve SPA assets.

## Troubleshooting

- If login/API calls fail in browser devtools, verify `VITE_API_BASE_URL`.
- If static assets are stale, rebuild with `npm run build` and refresh.
- If routes 404 in production, ensure FastAPI SPA fallback route is active.
