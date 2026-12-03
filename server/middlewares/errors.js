const multer = require("multer");

const notFound = (req, res, next) => {
    res.status(404).json({ success: false, message: "Not found" });
};

const errorHandler = (err, req, res, next) => {
    // Friendly file-upload errors (shape matches what the
    // frontend reads: data.message)
    if (err instanceof multer.MulterError) {
        const message =
            err.code === "LIMIT_FILE_SIZE"
                ? "Image must be smaller than 8MB"
                : err.message || "File upload failed";

        return res.status(400).json({
            success: false,
            message,
            error: {
                message,
                status: 400,
            },
        });
    }

    // Rejected by fileFilter in uploads.js
    if (
        err &&
        err.message === "Only image files are allowed"
    ) {
        return res.status(400).json({
            success: false,
            message: err.message,
            error: {
                message: err.message,
                status: 400,
            },
        });
    }

    if (err?.name === "CastError") {
        return res.status(400).json({
            success: false,
            message: "Invalid identifier",
        });
    }

    if (err?.name === "ValidationError") {
        return res.status(400).json({
            success: false,
            message: "Invalid request data",
        });
    }

    const statusCode = Number(err.statusCode || err.status) || 500;

    const message = statusCode < 500 ? err.message : "Internal server error";
    res.status(statusCode).json({ success: false, message, error: { message, status: statusCode } });
};

module.exports = {
    notFound,
    errorHandler
};
