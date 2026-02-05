import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, Loader2, Target, TrendingUp } from 'lucide-react';
import api from '../../services/api';

interface BlueprintAxis {
  axis: string;
  score: number;
  topics: number;
}

interface BlueprintResponse {
  axes: BlueprintAxis[];
  overallScore: number;
  totalTopics: number;
  classifiedTopics: number;
}

const AXIS_ORDER = ['History', 'Geography', 'Tamil', 'Maths', 'Science'];

const SyllabusBlueprint = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blueprint, setBlueprint] = useState<BlueprintResponse | null>(null);

  useEffect(() => {
    const fetchBlueprint = async () => {
      try {
        setError(null);
        const res = await api.get('/analytics/blueprint');
        setBlueprint(res.data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Unable to load blueprint analytics right now.');
      } finally {
        setLoading(false);
      }
    };

    fetchBlueprint();
  }, []);

  const orderedAxes = useMemo(() => {
    const map = new Map<string, BlueprintAxis>();
    blueprint?.axes.forEach((axis) => map.set(axis.axis, axis));
    return AXIS_ORDER.map((axisName) => map.get(axisName) || { axis: axisName, score: 0, topics: 0 });
  }, [blueprint]);

  const chart = useMemo(() => {
    const size = 420;
    const center = size / 2;
    const radius = 135;
    const levels = [20, 40, 60, 80, 100];
    const angleStep = 360 / AXIS_ORDER.length;

    const polarToCartesian = (index: number, value: number) => {
      const angle = (index * angleStep - 90) * (Math.PI / 180);
      const scaledRadius = radius * (value / 100);
      return {
        x: center + scaledRadius * Math.cos(angle),
        y: center + scaledRadius * Math.sin(angle),
      };
    };

    const gridPolygons = levels.map((level) =>
      AXIS_ORDER.map((_, index) => {
        const point = polarToCartesian(index, level);
        return `${point.x},${point.y}`;
      }).join(' '),
    );

    const axisLines = AXIS_ORDER.map((_, index) => {
      const point = polarToCartesian(index, 100);
      return { x1: center, y1: center, x2: point.x, y2: point.y };
    });

    const dataPolygon = orderedAxes.map((axis, index) => {
      const point = polarToCartesian(index, axis.score);
      return `${point.x},${point.y}`;
    }).join(' ');

    const labels = AXIS_ORDER.map((axisName, index) => {
      const point = polarToCartesian(index, 115);
      return { axisName, ...point };
    });

    return {
      size,
      center,
      levels,
      gridPolygons,
      axisLines,
      dataPolygon,
      labels,
      points: orderedAxes.map((axis, index) => ({
        ...polarToCartesian(index, axis.score),
        score: axis.score,
      })),
    };
  }, [orderedAxes]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full p-6 md:p-10">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-8"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>
        <div className="bg-white border border-red-100 text-red-600 rounded-3xl p-8">{error}</div>
      </div>
    );
  }

  return (
    <div className="w-full min-h-screen p-4 md:p-8 space-y-8">
      <div className="bg-white p-8 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <button
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 text-slate-500 hover:text-slate-800 mb-4"
          >
            <ChevronLeft className="w-4 h-4" />
            Back
          </button>
          <h1 className="text-3xl font-black text-slate-900">Syllabus Blueprint</h1>
          <p className="text-slate-500 mt-2">Your 5-axis mastery radar: History, Geography, Tamil, Maths, Science.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4">
            <p className="text-xs uppercase tracking-widest font-black text-slate-400">Overall</p>
            <p className="text-3xl font-black text-slate-900 mt-1">{blueprint?.overallScore || 0}%</p>
          </div>
          <div className="bg-slate-50 border border-slate-100 rounded-2xl px-5 py-4">
            <p className="text-xs uppercase tracking-widest font-black text-slate-400">Topics Measured</p>
            <p className="text-3xl font-black text-slate-900 mt-1">{blueprint?.classifiedTopics || 0}</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-5 gap-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-3 bg-white rounded-3xl border border-slate-100 shadow-sm p-4 md:p-8"
        >
          <svg viewBox={`0 0 ${chart.size} ${chart.size}`} className="w-full max-w-[480px] mx-auto">
            {chart.gridPolygons.map((points, index) => (
              <polygon
                key={index}
                points={points}
                fill={index % 2 === 0 ? '#f8fafc' : '#ffffff'}
                stroke="#dbeafe"
                strokeWidth={1}
              />
            ))}

            {chart.axisLines.map((line, index) => (
              <line key={index} {...line} stroke="#cbd5e1" strokeWidth={1.5} />
            ))}

            <polygon points={chart.dataPolygon} fill="rgba(37, 99, 235, 0.2)" stroke="#2563eb" strokeWidth={3} />

            {chart.points.map((point, index) => (
              <g key={index}>
                <circle cx={point.x} cy={point.y} r={6} fill="#2563eb" />
                <text x={point.x + 8} y={point.y - 8} fontSize="12" fontWeight="700" fill="#1e293b">
                  {point.score}%
                </text>
              </g>
            ))}

            {chart.labels.map((label) => (
              <text key={label.axisName} x={label.x} y={label.y} textAnchor="middle" fontSize="14" fontWeight="800" fill="#334155">
                {label.axisName}
              </text>
            ))}

            {chart.levels.map((level) => (
              <text
                key={level}
                x={chart.center + 8}
                y={chart.center - (135 * level) / 100}
                fontSize="10"
                fontWeight="700"
                fill="#94a3b8"
              >
                {level}
              </text>
            ))}
          </svg>
        </motion.div>

        <div className="lg:col-span-2 space-y-4">
          {orderedAxes.map((axis, index) => (
            <motion.div
              key={axis.axis}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-2xl border border-slate-100 p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="font-black text-slate-900">{axis.axis}</p>
                <p className="font-black text-primary">{axis.score}%</p>
              </div>
              <div className="mt-3 h-2 bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${axis.score}%` }} />
              </div>
              <p className="text-xs text-slate-400 mt-2 uppercase tracking-wider font-bold">{axis.topics} topics contributing</p>
            </motion.div>
          ))}

          <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4" />
              <p className="font-black text-sm uppercase tracking-widest">Revision Focus</p>
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              Spend the next 3 days on your lowest two axes. Mix 60% MCQ practice + 40% note revision.
            </p>
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-sm">
              <TrendingUp className="w-4 h-4" />
              Track this chart weekly to spot real progress.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SyllabusBlueprint;
