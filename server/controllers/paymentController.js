const asyncHandler = require("express-async-handler");
const axios = require("axios");
const crypto = require("crypto");
const mongoose = require("mongoose");
const UserPlan = require("../models/UserPlan");

const Payment = require("../models/Payment");
const Plan = require("../models/Plan");
const User = require("../models/User");

// ======================================================
// CREATE PAYMENT
// ======================================================

const createPayment = asyncHandler(async (req, res) => {
    // Checkout is intentionally paused until Paymob credentials, callbacks,
    // and end-to-end payment confirmation are operational.
    if (process.env.PAYMENTS_ENABLED !== "true") {
        return res.status(503).json({
            success: false,
            code: "PAYMENTS_UNAVAILABLE",
            message: "Paid plans are temporarily unavailable.",
        });
    }

    try {
        // ==================================================
        // GET REQUEST DATA
        // ==================================================

        const { planId, billingCycle } = req.body;

        const userId = req.user?._id;


        // ==================================================
        // CHECK AUTHENTICATED USER
        // ==================================================

        if (!userId) {
            return res.status(401).json({
                message: "User is not authenticated",
            });
        }

        // ==================================================
        // VALIDATE BILLING CYCLE
        // ==================================================

        if (
            !["monthly", "yearly"].includes(
                billingCycle
            )
        ) {
            return res.status(400).json({
                message:
                    "Billing cycle must be monthly or yearly",
            });
        }

        // ==================================================
        // GET PLAN
        // ==================================================

        const plan = await Plan.findById(planId);

        if (!plan) {
            return res.status(404).json({
                message: "Plan not found",
            });
        }


        // ==================================================
        // GET USER
        // ==================================================

        const user = await User.findById(userId);

        if (!user) {
            return res.status(404).json({
                message: "User not found",
            });
        }


        // ==================================================
        // GET PRICE
        // ==================================================

        const amount =
            billingCycle === "monthly"
                ? plan.monthlyPrice
                : plan.yearlyPrice;


        // ==================================================
        // VALIDATE PRICE
        // ==================================================

        if (
            typeof amount !== "number" ||
            amount <= 0
        ) {
            return res.status(400).json({
                message:
                    "This plan does not require payment",
            });
        }

        // ==================================================
        // CHECK PAYMOB ENV
        // ==================================================

        if (!process.env.PAYMOB_SECRET_KEY) {
            console.error(
                "❌ PAYMOB_SECRET_KEY is missing"
            );

            return res.status(500).json({
                message:
                    "Paymob secret key is not configured",
            });
        }

        if (!process.env.PAYMOB_INTEGRATION_ID) {
            console.error(
                "❌ PAYMOB_INTEGRATION_ID is missing"
            );

            return res.status(500).json({
                message:
                    "Paymob integration ID is not configured",
            });
        }


        // ==================================================
        // CREATE LOCAL PAYMENT
        // ==================================================

        const payment = await Payment.create({
            user: userId,
            plan: plan._id,
            billingCycle,
            amount,
            currency: "EGP",
            status: "pending",
        });


        // ==================================================
        // PREPARE USER NAME
        // ==================================================

        const nameParts = user.name
            .trim()
            .split(/\s+/);

        const firstName =
            nameParts[0] || "Customer";

        const lastName =
            nameParts.slice(1).join(" ") ||
            "User";

        // ==================================================
        // PAYMOB AMOUNT
        // EGP -> PIASTERS
        // ==================================================

        const amountInPiasters =
            Math.round(amount * 100);


        // ==================================================
        // PAYMOB INTENTION DATA
        // ==================================================

        const intentionData = {
            amount: amountInPiasters,

            currency: "EGP",

            payment_methods: [
                Number(
                    process.env
                        .PAYMOB_INTEGRATION_ID
                ),
            ],

            items: [
                {
                    name:
                        `${plan.name} subscription`,

                    amount:
                        amountInPiasters,

                    quantity: 1,

                    description:
                        `${plan.name} ${billingCycle} subscription`,
                },
            ],

            billing_data: {
                first_name: firstName,
                last_name: lastName,
                email: user.email,
                phone_number: "01000000000",
            },

            special_reference:
                payment._id.toString(),
        };



        // ==================================================
        // CREATE PAYMOB INTENTION
        // ==================================================

        const paymobResponse =
            await axios.post(
                "https://accept.paymob.com/v1/intention/",
                intentionData,
                {
                    headers: {
                        Authorization:
                            `Token ${process.env.PAYMOB_SECRET_KEY}`,

                        "Content-Type":
                            "application/json",
                    },

                    timeout: 30000,
                }
            );

        console.log(
            "========================================"
        );

        console.log(
            "✅ PAYMOB RESPONSE RECEIVED"
        );

        console.log(
            "========================================"
        );



        // ==================================================
        // CHECK CLIENT SECRET
        // ==================================================

        const clientSecret =
            paymobResponse.data?.client_secret;

        const intentionId =
            paymobResponse.data?.id;

        if (!clientSecret) {
            console.error(
                "❌ Paymob did not return client_secret"
            );

            payment.status = "failed";

            await payment.save();

            return res.status(500).json({
                message:
                    "Paymob did not return client secret",
            });
        }

        // ==================================================
        // SAVE PAYMOB INTENTION ID
        // ==================================================

        payment.transactionId =
            intentionId || null;

        await payment.save();

        console.log(
            "✅ Payment updated successfully"
        );

        // ==================================================
        // SUCCESS RESPONSE
        // ==================================================

        return res.status(201).json({
            message:
                "Payment created successfully",

            payment: {
                id: payment._id,

                plan: plan.name,

                billingCycle,

                amount,

                currency: "EGP",

                status: payment.status,
            },

            clientSecret,

            intentionId,
        });
    } catch {
        // ==================================================
        // TRY TO MARK PAYMENT AS FAILED
        // ==================================================

        const { planId, billingCycle } = req.body;
        const existingPayment = await Payment.findOne({
            user: req.user?._id,
            plan: planId,
            billingCycle,
            status: "pending",
        }).sort({ createdAt: -1 });
        if (existingPayment) {
            existingPayment.status = "failed";
            await existingPayment.save();
        }

        // ==================================================
        // SEND ERROR TO FRONTEND
        // ==================================================

        return res.status(502).json({
            success: false,
            message: "Payment provider could not start checkout.",
        });
    }
});

// ======================================================
// EXPORT
// ======================================================

// ======================================================
// PAYMOB WEBHOOK (transaction processed callback)
// POST /payments/webhook?hmac=...
// Activates a plan ONLY after the HMAC is verified and the
// transaction is successful and the amount matches.
// ======================================================

const HMAC_FIELDS = [
    "amount_cents",
    "created_at",
    "currency",
    "error_occured",
    "has_parent_transaction",
    "id",
    "integration_id",
    "is_3d_secure",
    "is_auth",
    "is_capture",
    "is_refunded",
    "is_standalone_payment",
    "is_voided",
    "order.id",
    "owner",
    "pending",
    "source_data.pan",
    "source_data.sub_type",
    "source_data.type",
    "success",
];

const getPath = (obj, path) =>
    path.split(".").reduce((o, k) => (o == null ? o : o[k]), obj);

const paymobWebhook = asyncHandler(async (req, res) => {
    if (process.env.PAYMENTS_ENABLED !== "true") {
        return res.status(503).json({ message: "Webhook not enabled" });
    }

    const secret = process.env.PAYMOB_HMAC_SECRET;

    if (!secret) {
        console.error("PAYMOB_HMAC_SECRET is not configured");
        return res.status(503).json({ message: "Webhook not configured" });
    }

    const obj = req.body?.obj;
    const received = String(req.query?.hmac || "");

    if (!obj || !received) {
        return res.status(400).json({ message: "Invalid payload" });
    }

    const message = HMAC_FIELDS.map((f) => {
        const v = getPath(obj, f);
        return v === undefined || v === null ? "" : String(v);
    }).join("");

    const expected = crypto
        .createHmac("sha512", secret)
        .update(message)
        .digest("hex");

    const a = Buffer.from(expected, "utf8");
    const b = Buffer.from(received, "utf8");

    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return res.status(401).json({ message: "Invalid signature" });
    }

    // Verified from here on. Always answer 200 so Paymob stops retrying.
    if (obj.success !== true || obj.pending === true || obj.is_refunded || obj.is_voided) {
        return res.status(200).json({ received: true });
    }

    const reference =
        obj.order?.merchant_order_id ||
        obj.payment_key_claims?.extra?.special_reference ||
        null;

    if (!reference || !mongoose.isValidObjectId(String(reference).split("_")[0])) {
        return res.status(200).json({ received: true });
    }

    const payment = await Payment.findById(String(reference).split("_")[0]);

    if (!payment || payment.status === "paid") {
        return res.status(200).json({ received: true });
    }

    // Amount must match what we asked Paymob to charge
    if (Number(obj.amount_cents) !== Math.round(payment.amount * 100)) {
        console.error("Paymob amount mismatch for payment", payment._id.toString());
        return res.status(200).json({ received: true });
    }

    const plan = await Plan.findById(payment.plan);

    if (!plan) {
        return res.status(200).json({ received: true });
    }

    payment.status = "paid";
    payment.paymobOrderId = String(obj.order?.id || "");
    payment.paymobPaymentId = String(obj.id || "");
    await payment.save();

    await UserPlan.updateMany(
        { user: payment.user, status: "active" },
        { status: "expired" }
    );

    const endDate = new Date();
    endDate.setDate(
        endDate.getDate() + (payment.billingCycle === "yearly" ? 365 : 30)
    );

    await UserPlan.create({
        user: payment.user,
        plan: plan._id,
        startDate: new Date(),
        endDate,
    });

    return res.status(200).json({ received: true });
});

module.exports = {
    createPayment,
    paymobWebhook,
};
