import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import passport from 'passport';
import { Strategy as DiscordStrategy } from 'passport-discord';
import { connectDatabase } from './config/database';
import { Role } from './models/Role';

// --- Import Routes --- //
import auth from './routes/auth';
import characters from './routes/characters';
import roles from './routes/roles';
import logs from './routes/logs';
import settings from './routes/settings';
import colors from './routes/colors';
import meta from './routes/meta';
import businesses from './routes/businesses';
import events from './routes/events';




const requiredEnvVars = [
    'MONGO_URL',
    'SESSION_SECRET',
    'DISCORD_CLIENT_ID',
    'DISCORD_CLIENT_SECRET',
    'DISCORD_CALLBACK_URL',
    'FRONTEND_URL'
];

async function migrateRoles() {
    await Role.updateMany(
        { '': { $exists: false } },
        {
            $set: {

            }
        }
    )
}

for (const envVar of requiredEnvVars) {
    if (!process.env[envVar]) {
        throw new Error(`Missing required environment variable: ${envVar}`);
    }
}

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const frontendUrl = process.env.FRONTEND_URL!;

app.use(express.json());

app.use(cors({
    origin: frontendUrl,
    credentials: true,
}));

app.set('trust proxy', 1);

app.use(session({
    secret: process.env.SESSION_SECRET!,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
        mongoUrl: process.env.MONGO_URL!,
        touchAfter: 24 * 3600,
    }),
    cookie: {
        secure: isProduction,
        httpOnly: true,
        sameSite: isProduction ? 'none' : 'lax',
        maxAge: 1000 * 60 * 60 * 24 * 7,
    },
}));

passport.serializeUser((user, done) => done(null, user));
passport.deserializeUser((obj: Express.User, done) => done(null, obj));

passport.use(new DiscordStrategy(
    {
        clientID: process.env.DISCORD_CLIENT_ID!,
        clientSecret: process.env.DISCORD_CLIENT_SECRET!,
        callbackURL: process.env.DISCORD_CALLBACK_URL!,
        scope: ['identify', 'guilds'],
    },
    (_accessToken, _refreshToken, profile, done) => done(null, profile)
));

app.use(passport.initialize());
app.use(passport.session());

app.use('/api/auth', auth);
app.use('/api/characters', characters);
app.use('/api/roles', roles);
app.use('/api/logs', logs);
app.use('/api/settings', settings);
app.use('/api/colors', colors);
app.use('/api/meta', meta);
app.use('/api/businesses', businesses);
app.use('/api/events', events);

const PORT = process.env.PORT || 7000;

const startServer = async () => {
    try {
        await connectDatabase();
        await migrateRoles();
        app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT} (env: ${process.env.NODE_ENV ?? 'development'}, frontend: ${frontendUrl})`));
    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

void startServer();