use("StockFlowDB");

print("INDEXED QUERY PERFORMANCE:");

db.products.find({
    SKU: "WM-101"
}).explain("executionStats");


print("COLLECTION SCAN PERFORMANCE:");

db.products.find({
    SKU: "WM-101"
}).hint({
    $natural: 1
}).explain("executionStats");


print("PERFORMANCE COMPARISON COMPLETED!");