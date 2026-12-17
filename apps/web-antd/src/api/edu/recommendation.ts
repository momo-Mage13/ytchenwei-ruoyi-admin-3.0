import { requestClient } from '#/api/request';

/** 个性化推荐 */
export namespace RecommendationAPI {
  export function my(courseId?: string) {
    return requestClient.get<any>('/education/recommendation/my', { params: { courseId } });
  }
}
