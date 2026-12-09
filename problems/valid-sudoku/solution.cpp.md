## Approach

Track seen digits for each row, column, and 3×3 box using bit sets or arrays. For each non-empty cell, check if its digit has already appeared in its row, column, or box.

## Complexity Analysis

- **Time Complexity:** O(1) — fixed 9×9 board
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <string>
#include <vector>
#include <array>
using namespace std;

class Solution {
public:
    bool isValidSudoku(vector<string>& board) {
        array<int, 9> rows{}, cols{}, boxes{};
        for (int i = 0; i < 9; i++) {
            for (int j = 0; j < 9; j++) {
                if (board[i][j] == '.') continue;
                int bit = 1 << (board[i][j] - '1');
                int box = (i / 3) * 3 + j / 3;
                if ((rows[i] & bit) || (cols[j] & bit) || (boxes[box] & bit))
                    return false;
                rows[i] |= bit;
                cols[j] |= bit;
                boxes[box] |= bit;
            }
        }
        return true;
    }
};
```

## Important Edge Cases

- Empty board (all '.'): valid
- Duplicate in a row, column, or box: invalid
- Board uses string rows with '.' for empty cells
