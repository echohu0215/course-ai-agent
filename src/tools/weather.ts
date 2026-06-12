import { tool } from "langchain"
import { z } from "zod"
import "dotenv/config"

// 定义天气工具，使用和风天气API
const API_KEY = process.env.QWEATHER_API_KEY
const NWS_API_BASE = "https://kf2k5m7g9d.re.qweatherapi.com";

export const weatherTool = tool(
  async (params: { city: string }) => {
    const res = await getRealWeather(params.city);
    return res;
  },
  {
    name: "weather",
    description: "获取指定位置的实时天气信息",
    schema: z.object({
      city: z.string(),
    }),
  }
)

// 请求天气数据
const makeNWSRequest = async <T>(url: string): Promise<T | null> => {
  try {
    const response = await fetch(url, {
      headers: API_KEY ? { "X-QW-Api-Key": API_KEY } : {},
    });
    if (!response.ok) {
      console.error(`NWS API request failed with status ${response.status}`, await response.text());
      throw new Error(`NWS API request failed with status ${response.status}`);
    }
    return response.json() as T;
  } catch (error) {
    console.error("Error making NWS request:", error);
    return null;
  }
};

// 根据城市名称获取ID
const getLocationID = async (cityName: string): Promise<string | null> => {
  const url = `${NWS_API_BASE}/geo/v2/city/lookup?location=${encodeURIComponent(cityName)}`;
  const data = await makeNWSRequest<any>(url);
  if (!data || data.code !== '200' || !data.location || data.location.length === 0) {
    console.error('Location lookup failed:', data);
    return null;
  }
  const item = data.location[0];
  return `${item.id}`;
};

// 获取实时天气
const getRealTimeWeather = async (cityId: string) => {
  const url = `${NWS_API_BASE}/v7/weather/now?location=${cityId}`;
  const data = await makeNWSRequest<any>(url);
  return data;
};

// 天气工具 - 调用和风天气API
async function getRealWeather(location: string) {
  // 首先使用地理编码API获取位置ID
  const cityId = await getLocationID(location);
  if (!cityId) {
    throw new Error(`无法找到位置: ${location}`);
  }

  // 获取实时天气数据
  const weatherData = await getRealTimeWeather(cityId);
  if (!weatherData || weatherData.code !== '200') {
    console.error('Weather data fetch failed:', weatherData);
    throw new Error(`获取天气数据失败: ${location}`);
  }

  const now = weatherData.now;

  // 返回与前端期望格式匹配的数据
  return {
    location: location,
    temperature: parseFloat(now.temp),
    feels_like: parseFloat(now.feelsLike),
    description: now.text,
    humidity: parseInt(now.humidity),
    wind_direction: now.windDir,
    wind_scale: now.windScale,
    wind_speed: parseFloat(now.windSpeed),
    pressure: parseInt(now.pressure),
    visibility: parseFloat(now.vis),
    updateTime: weatherData.updateTime,
    // 添加更多字段以增强显示
    icon: now.icon, // 天气图标
    obsTime: now.obsTime, // 观测时间
  };
}