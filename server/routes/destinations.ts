import { Router, Request, Response } from "express";
import {
  getAllThemes,
  getThemeDestinations,
  getDestinationDetail,
  getRecommendedCourses,
} from "../services/tourApiService";

const router = Router();

router.get("/themes", async (req: Request, res: Response) => {
  try {
    const data = await getAllThemes();
    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("테마 목록 조회 실패:", error);
    res.status(500).json({
      success: false,
      error: "여행지 정보를 불러오는데 실패했습니다.",
    });
  }
});

router.get("/recommended", async (req: Request, res: Response) => {
  try {
    const data = await getRecommendedCourses();
    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("추천 코스 조회 실패:", error);
    res.status(500).json({
      success: false,
      error: "추천 코스를 불러오는데 실패했습니다.",
    });
  }
});

router.get("/themes/:themeId", async (req: Request, res: Response) => {
  try {
    const { themeId } = req.params;
    const data = await getThemeDestinations(themeId);

    if (!data) {
      return res.status(404).json({
        success: false,
        error: "존재하지 않는 테마입니다.",
      });
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("테마 상세 조회 실패:", error);
    res.status(500).json({
      success: false,
      error: "테마 정보를 불러오는데 실패했습니다.",
    });
  }
});

router.get("/:contentId", async (req: Request, res: Response) => {
  try {
    const { contentId } = req.params;
    const data = await getDestinationDetail(contentId);

    if (!data) {
      return res.status(404).json({
        success: false,
        error: "존재하지 않는 여행지입니다.",
      });
    }

    res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("여행지 상세 조회 실패:", error);
    res.status(500).json({
      success: false,
      error: "여행지 정보를 불러오는데 실패했습니다.",
    });
  }
});

export default router;
