// Computes application summary statistics for the logged-in user via MongoDB aggregation.

import mongoose from 'mongoose';
import Application, { APPLICATION_STATUSES } from '../models/Application.js';
import asyncHandler from '../utils/asyncHandler.js';

// Aggregates status counts, total applications, recent additions, and upcoming follow-ups.
const getStats = asyncHandler(async function getStatsHandler(req, res) {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const startOfToday = new Date(now);
  // Start from today's UTC midnight so date-only followUpDate values for today are included.
  startOfToday.setUTCHours(0, 0, 0, 0);
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  // Convert user ID to ObjectId explicitly because aggregate() does not auto-cast strings.
  const userId = new mongoose.Types.ObjectId(req.user._id);

  const [aggregationResult] = await Application.aggregate([
    // Stage 1 ($match): Keep only applications owned by the logged-in user.
    {
      $match: {
        user: userId,
      },
    },
    // Stage 2 ($facet): Run four independent summary sub-pipelines on the matched documents.
    {
      $facet: {
        // Sub-pipeline 1: Group documents by status and sum 1 for each document to get per-status counts.
        byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],

        // Sub-pipeline 2: Count all matched applications for this user.
        totalCount: [{ $count: 'count' }],

        // Sub-pipeline 3: Match documents created in the last 7 days, then count them.
        addedLast7Days: [
          { $match: { createdAt: { $gte: sevenDaysAgo } } },
          { $count: 'count' },
        ],

        // Sub-pipeline 4: Match documents with a followUpDate in the next 7 days, then count them.
        upcomingFollowUps: [
          { $match: { followUpDate: { $gte: startOfToday, $lte: sevenDaysFromNow } } },
          { $count: 'count' },
        ],

        // Sub-pipeline 5: Fetch up to 5 upcoming follow-ups sorted soonest first for the dashboard list.
        upcomingFollowUpList: [
          { $match: { followUpDate: { $gte: startOfToday, $lte: sevenDaysFromNow } } },
          { $sort: { followUpDate: 1 } },
          { $limit: 5 },
          { $project: { company: 1, role: 1, status: 1, followUpDate: 1 } },
        ],
      },
    },
  ]);

  const statusCounts = {};
  for (const status of APPLICATION_STATUSES) {
    statusCounts[status] = 0;
  }
  for (const item of aggregationResult.byStatus) {
    statusCounts[item._id] = item.count;
  }

  const totalApplications = aggregationResult.totalCount[0]?.count || 0;
  const addedLast7Days = aggregationResult.addedLast7Days[0]?.count || 0;
  const upcomingFollowUps = aggregationResult.upcomingFollowUps[0]?.count || 0;
  const upcomingFollowUpList = aggregationResult.upcomingFollowUpList || [];

  res.status(200).json({
    success: true,
    stats: {
      statusCounts,
      totalApplications,
      addedLast7Days,
      upcomingFollowUps,
      upcomingFollowUpList,
    },
  });
});

export { getStats };
