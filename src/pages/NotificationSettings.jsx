import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Bell, BellOff, Moon, Clock } from "lucide-react";
import {
  TOPICS,
  getTopicPreferences,
  setTopicPreference,
  getQuietHours,
  setQuietHours,
  isPushSupported,
  getPermissionState,
  requestPushPermission,
} from "@/lib/pushNotifications";

const USER_TIMEZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

export default function NotificationSettings() {
  const [topicPrefs, setTopicPrefs] = useState(getTopicPreferences());
  const [quietHours, setQH] = useState(getQuietHours());
  const [permState, setPermState] = useState(getPermissionState());

  useEffect(() => {
    setPermState(getPermissionState());
  }, []);

  const handleTopicToggle = (topicId, enabled) => {
    setTopicPreference(topicId, enabled);
    setTopicPrefs(getTopicPreferences());
  };

  const handleQuietToggle = (enabled) => {
    const updated = { ...quietHours, enabled };
    setQuietHours(updated);
    setQH(updated);
  };

  const handleQuietTime = (field, value) => {
    const updated = { ...quietHours, [field]: value };
    setQuietHours(updated);
    setQH(updated);
  };

  const handleRequestPermission = async () => {
    const result = await requestPushPermission();
    setPermState(result);
  };

  const pushEnabled = isPushSupported() && permState === "granted";

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      <header className="bg-white shadow-sm sticky top-0 z-40">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link to="/account" className="text-gray-600 hover:text-gray-900">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-gray-900">Notification Settings</h1>
            <p className="text-xs text-gray-500">Control what you hear from SipDash</p>
          </div>
        </div>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-4 space-y-4">

        {/* Permission Banner */}
        {!pushEnabled && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
            <BellOff className="w-5 h-5 text-amber-600 mt-0.5 flex-shrink-0" />
            <div className="flex-1">
              <p className="font-semibold text-amber-900 text-sm">
                {permState === "denied"
                  ? "Notifications blocked"
                  : isPushSupported()
                    ? "Notifications not enabled"
                    : "Push not supported on this device"}
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                {permState === "denied"
                  ? "Please enable notifications in your browser settings to receive order updates."
                  : "Enable push notifications to stay informed about your orders and deals."}
              </p>
              {permState !== "denied" && isPushSupported() && (
                <button
                  onClick={handleRequestPermission}
                  className="mt-2 text-xs font-semibold text-amber-700 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition-colors"
                >
                  Enable Notifications
                </button>
              )}
            </div>
          </div>
        )}

        {pushEnabled && (
          <div className="bg-green-50 border border-green-200 rounded-2xl p-3 flex items-center gap-3">
            <Bell className="w-4 h-4 text-green-600 flex-shrink-0" />
            <p className="text-sm font-semibold text-green-800">Push notifications are enabled ✓</p>
          </div>
        )}

        {/* Notification Topics */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-50">
            <h2 className="font-bold text-gray-900 text-sm">Notification Topics</h2>
            <p className="text-xs text-gray-500 mt-0.5">Choose what you want to be notified about</p>
          </div>
          {Object.values(TOPICS).map((topic, i, arr) => (
            <div
              key={topic.id}
              className={`flex items-start justify-between px-4 py-3.5 ${i < arr.length - 1 ? "border-b border-gray-50" : ""}`}
            >
              <div className="flex-1 pr-3">
                <p className="font-medium text-gray-900 text-sm">{topic.label}</p>
                <p className="text-xs text-gray-500 mt-0.5">{topic.desc}</p>
                {topic.id === TOPICS.DEALS.id || topic.id === TOPICS.REORDER.id || topic.id === TOPICS.BACK_IN_STOCK.id ? (
                  <p className="text-xs text-amber-600 mt-0.5">Max 3 per day · frequency capped</p>
                ) : null}
                {topic.bypassQuietHours && (
                  <p className="text-xs text-blue-500 mt-0.5">Always delivered · bypasses quiet hours</p>
                )}
              </div>
              <button
                onClick={() => handleTopicToggle(topic.id, !topicPrefs[topic.id])}
                className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
                  topicPrefs[topic.id] ? "bg-amber-500" : "bg-gray-200"
                }`}
                role="switch"
                aria-checked={topicPrefs[topic.id]}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
                    topicPrefs[topic.id] ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          ))}
        </div>

        {/* Quiet Hours */}
        <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
          <div className="flex items-start justify-between px-4 py-3.5 border-b border-gray-50">
            <div className="flex items-start gap-3">
              <Moon className="w-5 h-5 text-indigo-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium text-gray-900 text-sm">Quiet Hours</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Snooze non-urgent notifications during set hours. Order updates are always sent.
                </p>
              </div>
            </div>
            <button
              onClick={() => handleQuietToggle(!quietHours.enabled)}
              className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ml-3 ${
                quietHours.enabled ? "bg-indigo-500" : "bg-gray-200"
              }`}
              role="switch"
              aria-checked={quietHours.enabled}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
                  quietHours.enabled ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>

          {quietHours.enabled && (
            <div className="px-4 py-3.5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Quiet from
                  </label>
                  <input
                    type="time"
                    value={quietHours.start}
                    onChange={e => handleQuietTime("start", e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> Until
                  </label>
                  <input
                    type="time"
                    value={quietHours.end}
                    onChange={e => handleQuietTime("end", e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-400">
                Tip: Cross-midnight ranges work (e.g., 22:00 – 08:00 means 10 PM to 8 AM). Timezone: {USER_TIMEZONE}
              </p>
            </div>
          )}
        </div>

        {/* Info note */}
        <div className="bg-gray-100 rounded-2xl p-4">
          <p className="text-xs text-gray-500 leading-relaxed">
            🔔 <strong>Note:</strong> These preferences are saved locally on this device. Order update notifications (confirmations, tracking, delivery) are always delivered and are not subject to quiet hours restrictions.
          </p>
        </div>
      </div>
    </div>
  );
}
