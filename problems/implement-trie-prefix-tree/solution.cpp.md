## Approach

Each trie node holds an array of 26 child pointers (a-z) and an end-of-word flag. Insert creates nodes along the word path. Search follows the path and checks the end flag. StartsWith follows the path without checking the end flag.

## Complexity Analysis

- **Time Complexity:** O(n) per operation, where n is the word/prefix length.
- **Space Complexity:** O(total characters inserted) for the trie structure.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

struct TrieNode {
    TrieNode* children[26] = {};
    bool isEnd = false;
};

class Trie {
    TrieNode root;
public:
    Trie() {}
    void insert(const string& word) {
        auto* node = &root;
        for (char c : word) {
            int i = c - 'a';
            if (!node->children[i]) node->children[i] = new TrieNode();
            node = node->children[i];
        }
        node->isEnd = true;
    }
    bool search(const string& word) {
        auto* node = &root;
        for (char c : word) {
            int i = c - 'a';
            if (!node->children[i]) return false;
            node = node->children[i];
        }
        return node->isEnd;
    }
    bool startsWith(const string& prefix) {
        auto* node = &root;
        for (char c : prefix) {
            int i = c - 'a';
            if (!node->children[i]) return false;
            node = node->children[i];
        }
        return true;
    }
};

class Solution {
public:
    vector<string> solve(vector<string>& operations, vector<string>& values) {
        vector<string> result;
        Trie* trie = nullptr;
        for (int i = 0; i < (int)operations.size(); i++) {
            const auto& op = operations[i];
            if (op == "Trie") {
                delete trie;
                trie = new Trie();
                result.push_back("null");
            } else if (op == "insert") {
                trie->insert(values[i]);
                result.push_back("null");
            } else if (op == "search") {
                result.push_back(trie->search(values[i]) ? "true" : "false");
            } else if (op == "startsWith") {
                result.push_back(trie->startsWith(values[i]) ? "true" : "false");
            }
        }
        delete trie;
        return result;
    }
};
```

## Important Edge Cases

- Search for a prefix that exists but isn't a complete word → returns false.
- Empty string insert/search → root node is the end marker.
- Overlapping words (e.g., "app" and "apple") both stored correctly.
