## Approach

Store all added points in a map of counts. For a query point (qx, qy), iterate over all stored points (px, py) that form a diagonal — both coordinates differ and `|qx-px| == |qy-py|`. Check if the two other corners (qx, py) and (px, qy) exist. Multiply the counts of the diagonal partner and the two corners.

## Complexity Analysis

- **Time Complexity:** O(n) per count query where n is the number of added points.
- **Space Complexity:** O(n) for point storage.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_map>
using namespace std;

class DetectSquares {
    unordered_map<long long, int> cnt;
    vector<pair<int,int>> pts;
    long long key(int x, int y) { return (long long)x * 100001 + y; }
public:
    DetectSquares() {}
    void add(int x, int y) {
        cnt[key(x, y)]++;
        pts.push_back({x, y});
    }
    int count(int qx, int qy) {
        int res = 0;
        for (auto& [px, py] : pts) {
            if (abs(qx - px) != abs(qy - py) || qx == px || qy == py) continue;
            res += cnt[key(qx, py)] * cnt[key(px, qy)];
        }
        return res;
    }
};

class Solution {
public:
    vector<int> runDetectSquares(vector<string>& operations, vector<vector<int>>& points) {
        DetectSquares ds;
        vector<int> result;
        for (int i = 0; i < (int)operations.size(); i++) {
            if (operations[i] == "add") {
                ds.add(points[i][0], points[i][1]);
                result.push_back(-1);
            } else {
                result.push_back(ds.count(points[i][0], points[i][1]));
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Duplicate points: each occurrence contributes to square count.
- No valid squares: return 0.
- Only count operations contribute to the returned result; add operations push -1.
