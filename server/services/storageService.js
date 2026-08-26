const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const BUCKET_NAME = process.env.GCS_BUCKET_NAME || "";
const USE_GCS = Boolean(BUCKET_NAME);

const LOCAL_UPLOAD_DIR = path.join(__dirname, "..", "uploads");

let bucket = null;
if (USE_GCS) {
	const { Storage } = require("@google-cloud/storage");
	const storage = new Storage();
	bucket = storage.bucket(BUCKET_NAME);
}

function randomKey(originalname) {
	const unique = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}`;
	return `uploads/${unique}${path.extname(originalname)}`;
}

async function saveFile(buffer, originalname, mimetype) {
	const storageKey = randomKey(originalname);

	if (USE_GCS) {
		const blob = bucket.file(storageKey);
		await blob.save(buffer, { contentType: mimetype, resumable: false });
		return { storageKey };
	}

	if (!fs.existsSync(LOCAL_UPLOAD_DIR))
		fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
	const localName = storageKey.replace(/^uploads\//, "");
	fs.writeFileSync(path.join(LOCAL_UPLOAD_DIR, localName), buffer);
	return { storageKey };
}

async function readFileBuffer(storageKey) {
	if (USE_GCS) {
		const [buffer] = await bucket.file(storageKey).download();
		return buffer;
	}
	const localName = storageKey.replace(/^uploads\//, "");
	return fs.readFileSync(path.join(LOCAL_UPLOAD_DIR, localName));
}

async function deleteFile(storageKey) {
	if (USE_GCS) {
		await bucket.file(storageKey).delete({ ignoreNotFound: true });
		return;
	}
	const localName = storageKey.replace(/^uploads\//, "");
	try {
		await fs.promises.unlink(path.join(LOCAL_UPLOAD_DIR, localName));
	} catch (err) {
		if (err.code !== "ENOENT") throw err;
	}
}

async function getServingUrl(storageKey) {
	if (USE_GCS) {
		const [url] = await bucket.file(storageKey).getSignedUrl({
			action: "read",
			expires: Date.now() + 60 * 60 * 1000,
		});
		return url;
	}
	return `/uploads/${storageKey.replace(/^uploads\//, "")}`;
}

module.exports = {
	saveFile,
	readFileBuffer,
	deleteFile,
	getServingUrl,
	USE_GCS,
};
