## Approach

Store point multiplicities in maps grouped by y-coordinate. For each `count` query `(qx, qy)`, enumerate every stored point `(ox, qy)` on the same row. The horizontal distance determines two possible vertical offsets for the opposite row. Multiply the frequencies of the three required corners.

## Complexity Analysis

- **Time Complexity:** O(1) average per `add`, O(k) per `count` where k is distinct x-values on the query row.
- **Space Complexity:** O(n) for point storage.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_map>
using namespace std;

class DetectSquares {
    // rows[y][x] = frequency of point (x, y)
    unordered_map<int, unordered_map<int, int>> rows;
public:
    DetectSquares() {}
    void add(int x, int y) { rows[y][x]++; }
    int count(int qx, int qy) {
        int total = 0;
        if (!rows.contains(qy)) return 0;
        for (auto& [ox, sameRowCnt] : rows[qy]) {
            if (ox == qx) continue;
            int side = ox - qx;
            auto freq = [&](int y, int x) -> int {
                auto it = rows.find(y);
                if (it == rows.end()) return 0;
                auto it2 = it->second.find(x);
                return it2 == it->second.end() ? 0 : it2->second;
            };
            total += sameRowCnt * freq(qy + side, qx) * freq(qy + side, ox);
            total += sameRowCnt * freq(qy - side, qx) * freq(qy - side, ox);
        }
        return total;
    }
};

class Solution {
public:
    vector<int> runDetectSquares(vector<string>& operations, vector<vector<int>>& points) {
        DetectSquares ds;
        vector<int> result;
        // Skip index 0 (constructor operation)
        for (int i = 1; i < (int)operations.size(); i++) {
            int x = points[i][0], y = points[i][1];
            if (operations[i] == "add") {
                ds.add(x, y);
            } else {
                result.push_back(ds.count(x, y));
            }
        }
        return result;
    }
};
```

## Important Edge Cases

- Constructor operation at index 0 is skipped — only `add` and `count` after it.
- Only `count` operations produce output; `add` does not append to results.
- Duplicate points: each occurrence multiplies the square count.
- No valid squares for a query: returns 0.
