#!/usr/bin/env node
"use strict";

const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const args = new Set(process.argv.slice(2));
const checkJs = args.size === 0 || args.has("--js");
const checkJson = args.size === 0 || args.has("--json");

const IGNORE_DIRS = new Set([".git", "node_modules", "definitions", "dist", "build"]);

function walk(dir, results = []) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (IGNORE_DIRS.has(entry.name)) continue;
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
            walk(full, results);
        } else if (entry.isFile()) {
            results.push(full);
        }
    }
    return results;
}

function isLikelyEsModule(rel, content) {
    if (rel.startsWith(`app${path.sep}`)) return true;
    if (rel.startsWith(`chrome-extension${path.sep}popup${path.sep}`)) return true;
    if (rel.startsWith(`chrome-extension${path.sep}shared${path.sep}`)) return true;
    return /^\s*(import|export)\s/m.test(content);
}

const files = walk(root);
let errors = 0;

if (checkJs) {
    const jsFiles = files.filter((f) => f.endsWith(".js") && !f.includes(`${path.sep}assets${path.sep}`));
    for (const file of jsFiles) {
        const rel = path.relative(root, file);
        const content = fs.readFileSync(file, "utf8");
        try {
            if (isLikelyEsModule(rel, content)) {
                execFileSync(process.execPath, ["--check", "--input-type=module"], {
                    input: content,
                    stdio: "pipe"
                });
            } else {
                execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
            }
        } catch (err) {
            errors++;
            console.error(`[JS ERROR] ${rel}`);
            if (err.stderr) console.error(err.stderr.toString("utf8").trim());
        }
    }
    console.log(`Checked ${jsFiles.length} JavaScript files.`);
}

if (checkJson) {
    const jsonFiles = files.filter((f) => {
        if (!f.endsWith(".json")) return false;
        const base = path.basename(f);
        if (base === ".notebooklm-auth.json" || base.startsWith("backup_")) return false;
        return true;
    });
    for (const file of jsonFiles) {
        const rel = path.relative(root, file);
        try {
            const raw = fs.readFileSync(file, "utf8");
            JSON.parse(raw);
        } catch (err) {
            errors++;
            console.error(`[JSON ERROR] ${rel}: ${err.message}`);
        }
    }
    console.log(`Checked ${jsonFiles.length} JSON files.`);
}

if (errors > 0) {
    console.error(`\nVerification failed with ${errors} error(s).`);
    process.exit(1);
}

console.log("\nAll checks passed.");
