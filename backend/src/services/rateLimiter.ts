
import redis from "../config/redis";

const rateLimitScript = `
local now = tonumber(ARGV[1])
local globalLimit = tonumber(ARGV[2])
local senderLimit = tonumber(ARGV[3])
local campaignLimit = tonumber(ARGV[4])
local minDelay = tonumber(ARGV[5])

local windowStart = math.floor(now / 3600000) * 3600000
local windowEnd = windowStart + 3600000
local ttl = math.max(1, math.ceil((windowEnd - now) / 1000))

local globalCount = tonumber(redis.call("GET", KEYS[1]) or "0")
local senderCount = tonumber(redis.call("GET", KEYS[2]) or "0")
local campaignCount = tonumber(redis.call("GET", KEYS[3]) or "0")

local globalWait = 0
local senderWait = 0
local campaignWait = 0
local delayWait = 0

if globalCount >= globalLimit then
    globalWait = windowEnd - now
end

if senderCount >= senderLimit then
    senderWait = windowEnd - now
end

if campaignLimit > 0 and campaignCount >= campaignLimit then
    campaignWait = windowEnd - now
end

local lastSender = tonumber(redis.call("GET", KEYS[4]) or "0")
local lastCampaign = tonumber(redis.call("GET", KEYS[5]) or "0")

local senderDelay = math.max(0, minDelay - (now - lastSender))
local campaignDelay = math.max(0, minDelay - (now - lastCampaign))

delayWait = math.max(senderDelay, campaignDelay)

local waitTime = math.max(
    globalWait,
    senderWait,
    campaignWait,
    delayWait
)

if waitTime > 0 then
    local reason = "minimum_delay"

    if globalWait == waitTime then
        reason = "global_hourly_limit"
    elseif senderWait == waitTime then
        reason = "sender_hourly_limit"
    elseif campaignWait == waitTime then
        reason = "campaign_hourly_limit"
    end

    return {0, waitTime, reason}
end

for i = 1, 3 do
    local count = redis.call("INCR", KEYS[i])
    if count == 1 then
        redis.call("EXPIRE", KEYS[i], ttl)
    end
end

local lastTTL = math.max(3600, math.ceil(minDelay / 1000) * 2)

redis.call("SET", KEYS[4], now, "EX", lastTTL)
redis.call("SET", KEYS[5], now, "EX", lastTTL)

return {1, 0, "allowed"}
`;

export async function reserveEmailSlot(
    senderId: string,
    campaignId: string,
    globalLimit: number,
    senderLimit: number,
    campaignLimit: number,
    minDelaySeconds: number
) {
    const now = Date.now();
    const windowStart = Math.floor(now / 3600000) * 3600000;

    const result = await redis.eval(
        rateLimitScript,
        5,
        `email:global:${windowStart}`,
        `email:sender:${senderId}:${windowStart}`,
        `email:campaign:${campaignId}:${windowStart}`,
        `email:last-sender:${senderId}`,
        `email:last-campaign:${campaignId}`,
        String(now),
        String(globalLimit),
        String(senderLimit),
        String(campaignLimit),
        String(minDelaySeconds * 1000)
    ) as [number, number, string];

    return {
        allowed: Number(result[0]) === 1,
        retryAfterMs: Number(result[1]),
        reason: result[2]
    };
}
