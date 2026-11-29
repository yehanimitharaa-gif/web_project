const express = require('express');
const router = express.Router();
const db = require('../database');

router.post('/suggest', (req, res) => {
  const { zScore, district, stream } = req.body;
  const numericZ = parseFloat(zScore);

  console.log(`Received request -> Stream: ${stream}, District: ${district}, Z-Score: ${numericZ}`);

  const query = `SELECT * FROM courses WHERE LOWER(TRIM(stream)) = LOWER(TRIM(?))`;

  db.all(query, [stream], (err, rows) => {
    if (err) {
      console.error('Database query error:', err.message);
      return res.status(500).json({ success: false, message: err.message });
    }

    console.log(`Found ${rows.length} courses for stream: ${stream}`);

    const suggestions = rows
      .map(course => {
        let cutoffs = {};
        try {
          cutoffs = JSON.parse(course.districtCutoffs || '{}');
        } catch (e) {
          cutoffs = {};
        }

        const matchingDistrictKey = Object.keys(cutoffs).find(
          d => d.toLowerCase() === district.toLowerCase()
        );

        const cutoffZ = matchingDistrictKey ? cutoffs[matchingDistrictKey] : null;

        if (cutoffZ === undefined || cutoffZ === null) return null;

        const diff = numericZ - cutoffZ;

        let chance = 'Reach';
        if (diff >= 0.2) chance = 'Safe';
        else if (diff >= 0) chance = 'Likely';

        return {
          ...course,
          districtCutoffs: cutoffs,
          cutoff: cutoffZ,
          margin: Math.round(diff * 100) / 100,
          chance
        };
      })
      .filter(Boolean);

    console.log(`Returning ${suggestions.length} valid suggestions.`);
    res.json({ success: true, data: suggestions });
  });
});

router.get('/university/:shortName', (req, res) => {
  const { shortName } = req.params;
  const query = `SELECT * FROM courses WHERE LOWER(TRIM(shortName)) = LOWER(TRIM(?))`;

  db.all(query, [shortName], (err, rows) => {
    if (err) {
      console.error('Database query error:', err.message);
      return res.status(500).json({ success: false, message: err.message });
    }

    const courses = rows.map(course => {
      let cutoffs = {};
      let yearContent = [];
      let jobMarket = {};
      try {
        cutoffs = JSON.parse(course.districtCutoffs || '{}');
        yearContent = JSON.parse(course.yearContent || '[]');
        jobMarket = JSON.parse(course.jobMarket || '{}');
      } catch (e) {}

      return {
        ...course,
        districtCutoffs: cutoffs,
        yearContent,
        jobMarket
      };
    });

    res.json({ success: true, data: courses });
  });
});

// NEW ROUTE: Get Dashboard Stats & Charts filtered by A/L Stream
router.get('/dashboard', (req, res) => {
  const stream = (req.query.stream || 'All').trim();

  const query =
    stream.toLowerCase() === 'all'
      ? `SELECT * FROM courses`
      : `SELECT * FROM courses WHERE LOWER(TRIM(stream)) = LOWER(TRIM(?))`;

  const params = stream.toLowerCase() === 'all' ? [] : [stream];

  db.all(query, params, (err, rows) => {
    if (err) {
      console.error('Dashboard query error:', err.message);
      return res.status(500).json({ success: false, message: err.message });
    }

    if (!rows || rows.length === 0) {
      return res.json({
        success: true,
        data: {
          stats: {
            mostSelectedUni: 'No data available',
            mostSelectedUniSub: 'No courses found for this stream',
            mostSelectedDegree: 'No data available',
            mostSelectedDegreeSub: 'Try another stream',
            highestCutoffDegree: 'No data available',
            highestCutoffSub: 'N/A'
          },
          highestIntake: [],
          highestCutoff: []
        }
      });
    }

    const barColors = ['#2563eb', '#10b981', '#7c3aed', '#f97316', '#0ea5e9'];

    // Helper to make short chart labels like "UoM Eng" or "UoC CS"
    const makeShortLabel = (course) => {
      const codePart = course.code ? course.code.split('-')[1] : '';
      return `${course.shortName} ${codePart || course.name.slice(0, 6)}`;
    };

    // 1. Top 5 Highest Intake Courses
    const sortedByIntake = [...rows].sort((a, b) => (b.intake || 0) - (a.intake || 0));
    const highestIntake = sortedByIntake.slice(0, 5).map((course, idx) => ({
      label: makeShortLabel(course),
      fullName: `${course.name} (${course.shortName})`,
      value: course.intake || 0,
      color: barColors[idx % barColors.length]
    }));

    // 2. Calculate Max/Avg Z-score per course for Highest Cutoff Chart
    const coursesWithZ = rows.map((course) => {
      let cutoffs = {};
      try {
        cutoffs = JSON.parse(course.districtCutoffs || '{}');
      } catch (e) {}
      const zValues = Object.values(cutoffs).map(Number).filter((n) => !isNaN(n));
      const maxZ = zValues.length > 0 ? Math.max(...zValues) : 0;
      return { ...course, maxZ };
    });

    const sortedByCutoff = [...coursesWithZ].sort((a, b) => b.maxZ - a.maxZ);
    const highestCutoff = sortedByCutoff.slice(0, 5).map((course, idx) => ({
      label: makeShortLabel(course),
      fullName: `${course.name} (${course.shortName})`,
      value: Number(course.maxZ.toFixed(2)),
      color: barColors[idx % barColors.length]
    }));

    // 3. Summary Stat Cards for this stream
    // Most Selected University (university with highest total student intake in this stream)
    const uniIntakeMap = {};
    rows.forEach((c) => {
      uniIntakeMap[c.university] = (uniIntakeMap[c.university] || 0) + (c.intake || 0);
    });
    const topUniEntry = Object.entries(uniIntakeMap).sort((a, b) => b[1] - a[1])[0];

    const topIntakeCourse = sortedByIntake[0];
    const topCutoffCourse = sortedByCutoff[0];

    res.json({
      success: true,
      data: {
        stats: {
          mostSelectedUni: topUniEntry ? topUniEntry[0] : 'University of Moratuwa',
          mostSelectedUniSub: topUniEntry ? `Total intake: ${topUniEntry[1]} students` : 'Top student preference',
          mostSelectedDegree: topIntakeCourse ? topIntakeCourse.name : 'N/A',
          mostSelectedDegreeSub: topIntakeCourse ? `${topIntakeCourse.shortName} • Intake: ${topIntakeCourse.intake}` : 'Most viewed & shortlisted',
          highestCutoffDegree: topCutoffCourse ? topCutoffCourse.name : 'N/A',
          highestCutoffSub: topCutoffCourse ? `${topCutoffCourse.shortName} • Peak Z-Score: ${topCutoffCourse.maxZ.toFixed(4)}` : 'Highest Z-score threshold'
        },
        highestIntake,
        highestCutoff
      }
    });
  });
});

module.exports = router;