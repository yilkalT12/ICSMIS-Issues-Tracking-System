# Railway Deployment Guide

## Prerequisites
- Railway account (https://railway.app)
- PostgreSQL database (can use Railway's PostgreSQL plugin)
- GitHub repository connected to Railway

## Backend Deployment

1. **Create a new Railway project**
   - Go to https://railway.app
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository
   - Select the `backend` directory as root

2. **Add PostgreSQL Database**
   - In your Railway project, click "New"
   - Select "Database" → "PostgreSQL"
   - Railway will automatically set the `DATABASE_URL` environment variable

3. **Set Environment Variables**
   Go to your backend service → "Variables" tab and add:
   ```
   DATABASE_URL=${{Postgres.DATABASE_URL}}
   JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
   JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this-in-production
   JWT_EXPIRES_IN=15m
   JWT_REFRESH_EXPIRES_IN=7d
   PORT=3000
   FRONTEND_URL=https://your-frontend-url.railway.app
   NODE_ENV=production
   ```

4. **Deploy**
   - Railway will automatically build and deploy using the `railway.toml` configuration
   - The backend will be available at `https://your-backend-url.railway.app`

## Frontend Deployment

1. **Create a new Railway project** (or use the same project)
   - Go to https://railway.app
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository
   - Select the `frontend` directory as root

2. **Set Environment Variables**
   Go to your frontend service → "Variables" tab and add:
   ```
   NEXT_PUBLIC_API_URL=https://your-backend-url.railway.app/api
   NEXT_PUBLIC_SOCKET_URL=https://your-backend-url.railway.app
   NODE_ENV=production
   ```

3. **Deploy**
   - Railway will automatically build and deploy using the `railway.toml` configuration
   - The frontend will be available at `https://your-frontend-url.railway.app`

## Database Migration

After deploying the backend, run the database migration:

1. Go to your backend service in Railway
2. Click "Deployments" tab
3. Click on the latest deployment
4. Click "Run Command"
5. Run: `npx prisma migrate deploy`

Or use Railway CLI:
```bash
railway run npx prisma migrate deploy
```

## Database Seeding

To seed the database with initial data:

1. Go to your backend service in Railway
2. Click "Deployments" tab
3. Click on the latest deployment
4. Click "Run Command"
5. Run: `npm run prisma:seed`

Or use Railway CLI:
```bash
railway run npm run prisma:seed
```

## Environment Variables Reference

### Backend
- `DATABASE_URL` - PostgreSQL connection string (auto-set by Railway PostgreSQL plugin)
- `JWT_SECRET` - Secret key for JWT token signing
- `JWT_REFRESH_SECRET` - Secret key for JWT refresh token signing
- `JWT_EXPIRES_IN` - JWT token expiration time (default: 15m)
- `JWT_REFRESH_EXPIRES_IN` - JWT refresh token expiration time (default: 7d)
- `PORT` - Port the backend runs on (default: 3000)
- `FRONTEND_URL` - Frontend URL for CORS configuration
- `NODE_ENV` - Environment mode (production)

### Frontend
- `NEXT_PUBLIC_API_URL` - Backend API URL
- `NEXT_PUBLIC_SOCKET_URL` - Backend WebSocket URL
- `NODE_ENV` - Environment mode (production)

## Troubleshooting

### Build Failures
- Check Railway logs for detailed error messages
- Ensure all dependencies are in `package.json`
- Verify `railway.toml` configuration is correct

### Database Connection Issues
- Ensure PostgreSQL plugin is added to your project
- Verify `DATABASE_URL` environment variable is set correctly
- Check if database migrations have been run

### CORS Issues
- Ensure `FRONTEND_URL` environment variable is set correctly in backend
- Verify frontend URL matches the actual deployed URL

### API Connection Issues
- Ensure `NEXT_PUBLIC_API_URL` is set correctly in frontend
- Verify backend is deployed and accessible
- Check if backend health endpoint is responding

## Monitoring

- Railway provides built-in monitoring and logs
- Check "Metrics" tab for CPU, memory, and network usage
- Check "Logs" tab for application logs
- Set up alerts for deployment failures or downtime

## Scaling

Railway automatically scales your application based on traffic:
- Horizontal scaling: Multiple instances
- Vertical scaling: More CPU and memory
- Configure in "Settings" → "Scaling"

## Custom Domain

To use a custom domain:
1. Go to your service in Railway
2. Click "Settings" → "Domains"
3. Click "Add Custom Domain"
4. Follow the DNS configuration instructions
