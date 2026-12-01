const EmbeddedPostgres = require('embedded-postgres').default || require('embedded-postgres');
const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');

async function start() {
    console.log('[PostgreSQL] Initializing cluster at:', dataDir);
    const pg = new EmbeddedPostgres({
        databaseDir: dataDir,
        user: 'postgres',
        password: 'password',
        port: 5432,
        persistent: true,
    });

    // Faqat yangi o'rnatishda init kerak
    if (!fs.existsSync(dataDir) || fs.readdirSync(dataDir).length === 0) {
        console.log('[PostgreSQL] Fresh install - initialising...');
        await pg.initialise();
    } else {
        console.log('[PostgreSQL] Existing data found - skipping init.');
    }
    
    console.log('[PostgreSQL] Starting server on port 5432...');
    await pg.start();
    console.log('[PostgreSQL] Server started successfully!');

    // Ensure 'eviko' database exists
    try {
        console.log('[PostgreSQL] Creating database "eviko" if not exists...');
        await pg.createDatabase('eviko');
        console.log('[PostgreSQL] Database "eviko" created.');
    } catch (err) {
        const msg = err && err.message ? err.message : String(err);
        if (msg.includes('already exists') || msg.includes('duplicate')) {
            console.log('[PostgreSQL] Database "eviko" already exists.');
        } else {
            console.log('[PostgreSQL] Database notice:', msg);
        }
    }

    console.log('[PostgreSQL] Ready and listening for connections on 127.0.0.1:5432');
    
    // Keep process alive indefinitely
    const keepAlive = setInterval(() => {}, 1000 * 60 * 60);

    const cleanup = async () => {
        clearInterval(keepAlive);
        console.log('[PostgreSQL] Stopping server gracefully...');
        try {
            await pg.stop();
        } catch (e) {}
        process.exit(0);
    };

    process.on('SIGINT', cleanup);
    process.on('SIGTERM', cleanup);
}

start().catch(err => {
    console.error('[PostgreSQL] Failed to start:', err);
    process.exit(1);
});
