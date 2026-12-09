## Approach

Store all added points in a map of counts. For a query point (qx, qy), consider every other point (px, py) with `px != qx` and `py == qy` (same y, different x) as a potential horizontal partner. The side length is `|qx - px|`. Check if the two other corners exist. The number of squares is the product of the counts of the missing corners times the count of the partner point.

Actually, the standard approach: for a query (qx, qy), iterate over all points (px, py) that form a diagonal (both x and y differ, and |qx-px| == |qy-py|). Then check if the other two corners exist.

## Complexity Analysis

- **Time Complexity:** O(n) per count query where n is the number of unique points.
- **Space Complexity:** O(n) for point storage.

## C++20 Implementation

```cpp
#include <vector>
#include <unordered_map>
using namespace std;

class DetectSquares {
    unordered_map<long long, int> cnt;
    vector<pair<int,int>> points;
    
    long long key(int x, int y) { return (long long)x * 100001 + y; }
public:
    DetectSquares() {}
    
    void add(vector<int> point) {
        cnt[key(point[0], point[1])]++;
        points.push_back({point[0], point[1]});
    }
    
    int count(vector<int> point) {
        int qx = point[0], qy = point[1], res = 0;
        for (auto& [px, py] : points) {
            if (abs(qx - px) != abs(qy - py) || qx == px || qy == py) continue;
            res += cnt[key(qx, py)] * cnt[key(px, qy)];
        }
        return res;
    }
};

class Solution {
public:
    vector<int> runDetectSquares(vector<string>& ops, vector<vector<vector<int>>>& vals) {
        DetectSquares ds;
        vector<int> result;
        for (int i = 0; i < (int)ops.size(); i++) {
            if (ops[i] == "add") {
                ds.add(vals[i][0]);
                result.push_back(-1);
            } else {
                result.push_back(ds.count(vals[i][0]));
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Duplicate points: each occurrence contributes to square count.
- No valid squares: return 0.
- Points along the same line: cannot form a square.
