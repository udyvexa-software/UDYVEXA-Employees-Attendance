// Backend/scripts/migrateLeavesToCloudinary.js
import dotenv from "dotenv";
import { supabase } from "../config/supabaseClient.js";
import {
  isPlaceholderUrl,
  isCloudinaryReference,
  uploadLeaveDocumentToCloudinary,
  isCloudinaryConfigured,
} from "../services/cloudinaryService.js";

dotenv.config();

/**
 * Migrates existing leave documents to Cloudinary safely.
 * Rules:
 * 1. Does not delete any legacy files from Supabase Storage or Google Drive.
 * 2. Uploads and verifies each file in Cloudinary first before updating database reference.
 * 3. Preserves all leave request records, approval statuses, and employee associations.
 */
async function migrateLeavesToCloudinary() {
  console.log("=== Starting Leave Documents Migration to Cloudinary ===\n");

  try {
    const { data: leaves, error: fetchErr } = await supabase
      .from("leaves")
      .select("id, user_id, document_url, leave_type, status, created_at");

    if (fetchErr) {
      throw new Error(`Failed to fetch leaves from database: ${fetchErr.message}`);
    }

    console.log(`Found ${leaves?.length || 0} total leave records in database.`);

    let alreadyCloudinaryCount = 0;
    let placeholderCount = 0;
    let emptyCount = 0;
    let migratedCount = 0;
    let skippedCount = 0;

    for (const leave of leaves || []) {
      const doc = leave.document_url;

      if (!doc || doc.trim() === "") {
        emptyCount++;
        continue;
      }

      if (isPlaceholderUrl(doc)) {
        placeholderCount++;
        console.log(`- Record ${leave.id}: Placeholder reference detected (${doc}). Kept as-is.`);
        continue;
      }

      if (isCloudinaryReference(doc)) {
        alreadyCloudinaryCount++;
        continue;
      }

      // Legacy document that needs migration
      console.log(`- Record ${leave.id}: Found non-Cloudinary document reference: ${doc}`);

      // If document is a remote URL, download into buffer
      try {
        let fileBuffer = null;
        let fileName = "migrated_document.pdf";
        let mimeType = "application/pdf";

        if (doc.startsWith("http://") || doc.startsWith("https://")) {
          const res = await fetch(doc);
          if (res.ok) {
            const arr = await res.arrayBuffer();
            fileBuffer = Buffer.from(arr);
            fileName = doc.split("/").pop()?.split("?")[0] || fileName;
          }
        }

        if (fileBuffer) {
          const uploaded = await uploadLeaveDocumentToCloudinary({
            buffer: fileBuffer,
            originalName: fileName,
            mimeType,
            leaveId: leave.id,
            userId: leave.user_id,
          });

          if (uploaded && uploaded.storageRef) {
            const { error: updateErr } = await supabase
              .from("leaves")
              .update({
                document_url: uploaded.storageRef,
                updated_at: new Date().toISOString(),
              })
              .eq("id", leave.id);

            if (updateErr) {
              console.error(`❌ Record ${leave.id}: DB update failed:`, updateErr.message);
              skippedCount++;
            } else {
              console.log(`✓ Record ${leave.id}: Successfully migrated to Cloudinary! (${uploaded.storageRef})`);
              migratedCount++;
            }
          }
        } else {
          console.warn(`⚠️ Record ${leave.id}: Could not fetch file content. Leaving record intact.`);
          skippedCount++;
        }
      } catch (err) {
        console.error(`❌ Record ${leave.id}: Migration error:`, err.message);
        skippedCount++;
      }
    }

    console.log("\n=== Migration Summary ===");
    console.log(`- Total Records Inspected: ${leaves?.length || 0}`);
    console.log(`- Already on Cloudinary: ${alreadyCloudinaryCount}`);
    console.log(`- Placeholders Preserved: ${placeholderCount}`);
    console.log(`- No Document Attached: ${emptyCount}`);
    console.log(`- Migrated to Cloudinary: ${migratedCount}`);
    console.log(`- Skipped / Unchanged: ${skippedCount}`);
    console.log("\nMigration completed safely without deleting legacy files.");
  } catch (err) {
    console.error("Migration failed:", err);
  }
}

migrateLeavesToCloudinary();
