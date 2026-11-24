import { env } from '../config/env.js';
import { Thumbnail } from '../models/Thumbnail.js';
import { sendSuccess } from '../utils/apiResponse.js';

export async function overview(req, res) {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [totalThumbnails, generatedToday, recent] = await Promise.all([
    Thumbnail.countDocuments({ user: req.user._id }),
    Thumbnail.countDocuments({ user: req.user._id, createdAt: { $gte: startOfDay } }),
    Thumbnail.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(3),
  ]);

  res.set('Cache-Control', 'no-store');
  return sendSuccess(res, {
    message: 'Account overview loaded.',
    data: {
      account: {
        user: req.user.toPublic(),
        totalThumbnails,
        generatedToday,
        dailyLimit: env.generateDailyLimit,
        galleryLimit: env.maxThumbnailsPerUser,
        recent: recent.map((thumbnail) => thumbnail.toPublic()),
      },
    },
  });
}
