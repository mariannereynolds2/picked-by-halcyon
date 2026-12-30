# Picked by Halcyon — reader redesign preview
Open /redesign/ on the reader-redesign-preview Cloudflare branch. Keep main/production untouched.

## This revision
- Centered editorial typography wordmark; the old top pictogram has been removed.
- Carousel controls positioned at cover midpoint, with header View all links preserved.
- Photorealistic banners served as complete WebP images; mobile covers use full-image fit.
- 138 existing books and 129 authors preserved. Restored 28 descriptions/hooks and existing editorial notes from the original feature pages, for 32 supplied descriptions total. Remaining 106 records lack source descriptions in the existing catalog and are explicitly marked unavailable rather than fabricated.
- Amazon listings could not be verified directly. Price buttons go to the precise existing listing. Use amazon-price-verification.csv to collect exact current prices by marketplace, format, currency, source and timestamp; never present guesses or another seller's price as Amazon's. Optional catalog price object: {verified:true,amount:"...",currency:"USD",format:"Kindle",checkedAt:"...",sourceUrl:"..."}.
- Reader sign-in uses passwordless 15-minute single-use links via the existing Resend sender, securely hashed session tokens, same-origin POST checks, and an isolated READER_DB binding. Saved books, reading shelves, follows, private ratings and private reviews sync across sessions. Readers can update their name and delete their account. Guest activity stays on-device; guest saved books/follows can be copied explicitly.
- No public community ratings, posting, paid membership/subscription or author claiming implemented. Keep private review drafts private until moderation and policy are reviewed.

Database: apply reader-preview-schema.sql and reader-preview-seed.sql only to the isolated preview DB. The seed stores catalog IDs, not personal information. The production PBH_DB stays untouched. Before promoting the feature, independently review email delivery, privacy policy, moderation, accessibility, rate limits, and test account deletion and end-to-end sign-in.

## Reader registration and onboarding
The preview now supports a private reader profile with first/last name, unique username, favourite genres, password sign-in and a one-time six-digit email verification code. Registration uses browser PBKDF2-SHA256 (600,000 iterations), a unique server salt and a private HMAC pepper (READER_AUTH_SECRET). No raw password is stored. The existing email-link flow remains a recovery/sign-in route for established accounts only. Apply reader-onboarding-schema.sql after the original schema; it adds independent tables and preserves legacy accounts. The onboarding stage is server-enforced; at least 20 distinct valid catalog IDs must be selected before setting a year-specific goal. Prior reads are not counted as new goal completions. In-app notifications record account verification and goal-setting events. No public community posting or push notifications. Review deployment runtime and security before any production promotion.
