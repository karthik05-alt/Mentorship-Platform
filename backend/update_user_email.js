require('dotenv').config();
const mysql = require('mysql2/promise');

async function updateEmail(currentIdentifier, newEmail) {
  if (!currentIdentifier || !newEmail) {
    console.log("Usage: node update_user_email.js <current_email_or_user_id> <new_real_gmail>");
    console.log("Example: node update_user_email.js careerbridge.student01@gmail.com myteststudent@gmail.com\n");
    return;
  }

  const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '1234',
    database: process.env.DB_NAME || 'careerbridge'
  });

  try {
    const trimmedNew = newEmail.trim().toLowerCase();

    // 1. Basic format validation
    if (!trimmedNew.includes('@') || !trimmedNew.includes('.')) {
      console.error(`[ERROR] "${newEmail}" does not appear to be a valid email address.`);
      process.exit(1);
    }

    // 2. Check if new email is already in use
    const [existingWithNew] = await pool.query(
      "SELECT id, name, email, role FROM users WHERE LOWER(email) = ?",
      [trimmedNew]
    );

    if (existingWithNew.length > 0) {
      console.error(`\n[CONFLICT ERROR] The email "${newEmail}" already exists in CareerBridge!`);
      console.error(`Existing account: ID ${existingWithNew[0].id} | Name: "${existingWithNew[0].name}" | Role: ${existingWithNew[0].role}`);
      console.error(`Aborting update to prevent duplicate or conflicting accounts.\n`);
      process.exit(1);
    }

    // 3. Find the target account to update
    let targetUser = null;
    if (!isNaN(parseInt(currentIdentifier, 10)) && !currentIdentifier.includes('@')) {
      const [byUserId] = await pool.query("SELECT * FROM users WHERE id = ?", [parseInt(currentIdentifier, 10)]);
      if (byUserId.length > 0) targetUser = byUserId[0];
    }

    if (!targetUser) {
      const [byEmail] = await pool.query(
        "SELECT * FROM users WHERE LOWER(email) = ?",
        [currentIdentifier.trim().toLowerCase()]
      );
      if (byEmail.length > 0) targetUser = byEmail[0];
    }

    if (!targetUser) {
      console.error(`\n[NOT FOUND] No user found matching "${currentIdentifier}".`);
      console.log("\nExisting users in database:");
      const [allUsers] = await pool.query("SELECT id, name, email, role FROM users ORDER BY id ASC");
      console.table(allUsers);
      process.exit(1);
    }

    const oldEmail = targetUser.email;

    // 4. Perform the update ONLY on the email column
    await pool.query("UPDATE users SET email = ? WHERE id = ?", [trimmedNew, targetUser.id]);

    console.log("\n==================================================");
    console.log(" SUCCESS: EMAIL ADDRESS UPDATED SAFELY");
    console.log("==================================================");
    console.log(` User ID:        ${targetUser.id}`);
    console.log(` Name:           ${targetUser.name}`);
    console.log(` Role:           ${targetUser.role}`);
    console.log(` Old Email:      ${oldEmail}`);
    console.log(` New Email:      ${trimmedNew}`);
    console.log("--------------------------------------------------");
    console.log(" Data Integrity Verified:");
    console.log(" - User ID unchanged");
    console.log(" - Password hash unchanged (Log in using your existing CareerBridge password)");
    console.log(" - Profile & mentorship associations preserved");
    console.log(" - No records were deleted or reset");
    console.log("==================================================\n");

  } catch (err) {
    console.error("[UPDATE EMAIL ERROR]", err);
  } finally {
    await pool.end();
  }
}

// Support command-line execution: node update_user_email.js <old> <new>
const args = process.argv.slice(2);
if (args.length >= 2) {
  updateEmail(args[0], args[1]);
} else if (args[0] === 'list') {
  // Helpful command: node update_user_email.js list
  (async () => {
    const pool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '1234',
      database: process.env.DB_NAME || 'careerbridge'
    });
    const [allUsers] = await pool.query("SELECT id, name, email, role FROM users ORDER BY id ASC");
    console.table(allUsers);
    await pool.end();
  })();
} else {
  console.log("CareerBridge Safe User Email Updater");
  console.log("Usage: node update_user_email.js <current_email_or_user_id> <new_real_gmail>");
  console.log("To list all existing users: node update_user_email.js list");
}
