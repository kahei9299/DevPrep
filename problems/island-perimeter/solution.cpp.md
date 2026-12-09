## Approach

For each land cell, contribute 4 to the perimeter, then subtract 2 for each adjacent land cell (each shared edge removes one side from each of the two neighbors). Only check right and down neighbors to avoid double-counting.

## Complexity Analysis

- **Time Complexity:** O(m × n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int islandPerimeter(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size();
        int peri = 0;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 0) continue;
                peri += 4;
                if (i + 1 < m && grid[i + 1][j]) peri -= 2;
                if (j + 1 < n && grid[i][j + 1]) peri -= 2;
            }
        }
        return peri;
    }
};
```

## Important Edge Cases

- Single cell island → perimeter is 4.
- Full grid of land → only border cells contribute external edges.
- No land → 0.
