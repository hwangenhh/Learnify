const { pool } = require("./backend/db/connect");

async function diagnose() {
    try {
        const [users] = await pool.query("SELECT * FROM users LIMIT 1");
        if (users.length > 0) {
            console.log("USER_KEYS_START");
            console.log(Object.keys(users[0]).join(','));
            console.log("USER_DATA_START");
            console.log(JSON.stringify(users[0]));
            console.log("DIAGNOSE_END");
        } else {
            console.log("NO_USERS_FOUND");
        }
        process.exit(0);
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
}

diagnose();
